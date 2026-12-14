#!/usr/bin/env python3
"""Bake labeled HUD overlays into a README demo reel (MP4 + GIF)."""

from __future__ import annotations

import json
import math
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
CLIPS = ROOT / "public" / "clips"
OUT_MP4 = ROOT / "docs" / "demo.mp4"
OUT_GIF = ROOT / "docs" / "demo.gif"
DET_PATH = ROOT / "fixtures" / "cv" / "opening-reel-detections.json"
CUES_PATH = ROOT / "fixtures" / "demo" / "cues.json"
REEL_PATH = ROOT / "fixtures" / "demo" / "opening-reel.json"

ORANGE = (31, 130, 246)  # BGR Cloudflare orange mid
ORANGE_HI = (120, 192, 255)
ORANGE_LO = (10, 90, 196)
MAKE = (140, 214, 61)
MISS = (92, 92, 255)
WHITE = (245, 245, 247)

MAX_GAP_MS = 420
BALL_TRAIL_MS = 700


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def box_at(keys: list[dict], t: float) -> list[float] | None:
    if not keys:
        return None
    if t < keys[0]["t"] - 40 or t > keys[-1]["t"] + 40:
        return None
    for i in range(len(keys) - 1):
        k0, k1 = keys[i], keys[i + 1]
        if k0["t"] <= t <= k1["t"]:
            if k1["t"] - k0["t"] > MAX_GAP_MS:
                return None
            f = 0 if k1["t"] == k0["t"] else (t - k0["t"]) / (k1["t"] - k0["t"])
            return [lerp(k0["b"][j], k1["b"][j], f) for j in range(4)]
    last = keys[-1]
    if abs(t - last["t"]) <= 80:
        return list(last["b"])
    return None


def point_at(keys: list[dict], t: float) -> list[float] | None:
    if not keys:
        return None
    if t < keys[0]["t"] - 40 or t > keys[-1]["t"] + 120:
        return None
    for i in range(len(keys) - 1):
        k0, k1 = keys[i], keys[i + 1]
        if k0["t"] <= t <= k1["t"]:
            if k1["t"] - k0["t"] > MAX_GAP_MS:
                return None
            f = 0 if k1["t"] == k0["t"] else (t - k0["t"]) / (k1["t"] - k0["t"])
            return [lerp(k0["p"][0], k1["p"][0], f), lerp(k0["p"][1], k1["p"][1], f)]
    last = keys[-1]
    if abs(t - last["t"]) <= 100:
        return list(last["p"])
    return None


def sample_team(frame: np.ndarray, box: list[float]) -> str | None:
    h, w = frame.shape[:2]
    nx, ny, nw, nh = box
    sx = max(0, int((nx + nw * 0.3) * w))
    sy = max(0, int((ny + nh * 0.18) * h))
    sw = max(2, int(nw * 0.4 * w))
    sh = max(2, int(nh * 0.22 * h))
    patch = frame[sy : sy + sh, sx : sx + sw]
    if patch.size == 0:
        return None
    avg = float(patch.mean())
    return "BKN" if avg > 118 else "DET"


def tag_label(player: str, number: str | None) -> str:
    parts = player.strip().split()
    last = parts[-1].upper() if parts else player.upper()
    return f"#{number}  {last}" if number else last


def cue_result(cue: dict) -> str | None:
    r = cue.get("result")
    if r in ("make", "miss"):
        return r
    if cue.get("kind") == "MISS":
        return "miss"
    if cue.get("kind") in ("DUNK", "MAKE"):
        return "make"
    return None


def draw_corner(img: np.ndarray, ax, ay, bx, by, cx, cy, c0, c1, thickness: int):
    # Approximate gradient with two polylines.
    overlay = img.copy()
    pts1 = np.array([[bx, by], [ax, ay]], np.int32)
    pts2 = np.array([[ax, ay], [cx, cy]], np.int32)
    cv2.polylines(overlay, [pts1], False, c0, thickness, cv2.LINE_AA)
    cv2.polylines(overlay, [pts2], False, c1, thickness, cv2.LINE_AA)
    cv2.addWeighted(overlay, 0.85, img, 0.15, 0, img)


def draw_brackets(img: np.ndarray, x, y, w, h, thickness: int = 3):
    length = max(10, int(min(18, h * 0.2)))
    corners = [
        (x, y, x + length, y, x, y + length),
        (x + w, y, x + w - length, y, x + w, y + length),
        (x, y + h, x + length, y + h, x, y + h - length),
        (x + w, y + h, x + w - length, y + h, x + w, y + h - length),
    ]
    for ax, ay, bx, by, cx, cy in corners:
        draw_corner(img, int(ax), int(ay), int(bx), int(by), int(cx), int(cy), ORANGE_LO, ORANGE, thickness + 2)
        draw_corner(img, int(ax), int(ay), int(bx), int(by), int(cx), int(cy), ORANGE_LO, ORANGE_HI, thickness + 1)
        draw_corner(img, int(ax), int(ay), int(bx), int(by), int(cx), int(cy), ORANGE_HI, ORANGE, max(1, thickness - 1))


def draw_result_mark(img: np.ndarray, cx: int, cy: int, result: str, size: int = 11):
    """Geometric ✓ / ✕ — OpenCV Hershey fonts mangle Unicode and look cropped."""
    color = MAKE if result == "make" else MISS
    if result == "make":
        pts = np.array(
            [
                [cx - size // 2, cy],
                [cx - size // 6, cy + size // 2],
                [cx + size // 2, cy - size // 2],
            ],
            np.int32,
        )
        cv2.polylines(img, [pts], False, color, 2, cv2.LINE_AA)
    else:
        s = size // 2
        cv2.line(img, (cx - s, cy - s), (cx + s, cy + s), color, 2, cv2.LINE_AA)
        cv2.line(img, (cx + s, cy - s), (cx - s, cy + s), color, 2, cv2.LINE_AA)


def draw_tag(img: np.ndarray, text: str, x: int, y: int, result: str | None, box_w: int = 0):
    font = cv2.FONT_HERSHEY_SIMPLEX
    scale = 0.55
    thick = 1
    (tw, th), _ = cv2.getTextSize(text, font, scale, thick)
    mark_w = 22 if result else 0
    pad_x, pad_y = 10, 8
    bw, bh = tw + pad_x * 2 + mark_w, th + pad_y * 2
    H, W = img.shape[:2]
    margin = 18
    # Keep the whole chip (incl. make/miss mark) inside the frame — never flush to an edge.
    if x < margin + 24 and box_w > 0:
        lx = x + box_w + 6  # sit to the right of a left-edge player
    elif x + bw + margin > W:
        lx = W - bw - margin
    else:
        lx = x
    lx = max(margin, min(lx, W - bw - margin))
    ly = y - bh - 10
    if ly < margin:
        ly = min(y + 8, H - bh - margin)
    ly = max(margin, min(ly, H - bh - margin))
    cv2.rectangle(img, (lx, ly), (lx + bw, ly + bh), (12, 12, 16), -1)
    border = MAKE if result == "make" else MISS if result == "miss" else ORANGE
    cv2.rectangle(img, (lx, ly), (lx + 3, ly + bh), border, -1)
    tx = lx + pad_x
    if result:
        draw_result_mark(img, lx + pad_x + 6, ly + bh // 2, result, size=12)
        tx = lx + pad_x + mark_w
    color = MAKE if result == "make" else MISS if result == "miss" else WHITE
    cv2.putText(img, text, (tx, ly + bh - pad_y - 1), font, scale, color, thick, cv2.LINE_AA)


def draw_callouts(img: np.ndarray, cues: list[dict]):
    """Bottom-right make/miss chips — fully inside the frame (safe margins)."""
    font = cv2.FONT_HERSHEY_SIMPLEX
    H, W = img.shape[:2]
    # Sit clearly above the broadcast scorebug so chips aren't flush with the frame edge.
    y = H - 52
    for cue in reversed([c for c in cues if not c.get("secondary")]):
        result = cue_result(cue)
        kind = str(cue.get("kind", "")).upper()
        player = str(cue.get("player", "")).split()[-1].upper()
        label = f"{kind}  {player}"
        scale = 0.62
        (tw, th), _ = cv2.getTextSize(label, font, scale, 1)
        mark_w = 30 if result else 12
        pad_x, pad_y = 14, 11
        bw, bh = tw + pad_x * 2 + mark_w, th + pad_y * 2
        lx = W - bw - 20
        ly = y - bh
        if ly < 12:
            break
        cv2.rectangle(img, (lx, ly), (lx + bw, ly + bh), (10, 10, 14), -1)
        edge = MAKE if result == "make" else MISS if result == "miss" else ORANGE
        cv2.rectangle(img, (lx, ly), (lx + 4, ly + bh), edge, -1)
        if result:
            draw_result_mark(img, lx + 20, ly + bh // 2, result, size=14)
        cv2.putText(img, label, (lx + mark_w + 8, ly + bh - pad_y - 2), font, scale, WHITE, 1, cv2.LINE_AA)
        y = ly - 12


def unique_primary(cues: list[dict]) -> list[dict]:
    seen = set()
    out = []
    for c in cues:
        if c.get("secondary"):
            continue
        key = f"{c.get('team')}:{c.get('number')}:{c.get('player')}"
        if key in seen:
            continue
        seen.add(key)
        out.append(c)
    return out


def score_match(box, area, team, want, tip):
    score = area * 10
    if want and team == want:
        score += 0.06
    if want and team and team != want:
        score -= 0.05
    if tip is not None:
        cx = box[0] + box[2] / 2
        cy = box[1] + box[3] / 2
        dist = math.hypot(cx - tip[0], cy - tip[1])
        score += max(0, 0.1 - dist * 0.1)
    return score


def render_clip(clip: dict, det: dict, cues: list[dict], out_fps: float = 30.0) -> list[np.ndarray]:
    path = CLIPS / f"{clip['id']}.mp4"
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise SystemExit(f"Cannot open {path}")
    src_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    trim = float(clip.get("trimStartMs") or 0)
    end = float(clip["durationMs"])
    start_frame = int(round(trim / 1000.0 * src_fps))
    end_frame = min(int(round(end / 1000.0 * src_fps)), int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0) - 1)
    # Keep wall-clock length correct when source is 60fps and we emit 30fps.
    stride = max(1, int(round(src_fps / out_fps)))
    sticky: dict[str, dict] = {}
    team_cache: dict[str, str] = {}
    frames: list[np.ndarray] = []
    idx = 0

    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if idx < start_frame:
            idx += 1
            continue
        if idx > end_frame:
            break
        t_ms = (idx / src_fps) * 1000.0
        keep = (idx - start_frame) % stride == 0
        idx += 1
        if not keep:
            continue

        H, W = frame.shape[:2]
        drawn = []
        for p in det.get("players", []):
            b = box_at(p["keys"], t_ms)
            if not b:
                continue
            team = team_cache.get(p["id"])
            sampled = sample_team(frame, b)
            if sampled:
                team = sampled
                team_cache[p["id"]] = sampled
            x, y, w, h = b[0] * W, b[1] * H, b[2] * W, b[3] * H
            draw_brackets(frame, x, y, w, h)
            drawn.append({"id": p["id"], "box": b, "team": team, "area": b[2] * b[3]})

        hoop = box_at(det.get("hoop", {}).get("keys", []), t_ms)
        if hoop:
            draw_brackets(frame, hoop[0] * W, hoop[1] * H, hoop[2] * W, hoop[3] * H, 2)

        active = [c for c in cues if c["startMs"] <= t_ms <= c["endMs"] and not c.get("secondary")]
        ball_result = None
        for c in active:
            r = cue_result(c)
            if r in ("make", "miss"):
                ball_result = r
                break
        ball_color = MAKE if ball_result == "make" else MISS if ball_result == "miss" else ORANGE

        ball_keys = det.get("ball", {}).get("keys", [])
        trail = [k for k in ball_keys if k["t"] <= t_ms + 40 and t_ms - k["t"] < BALL_TRAIL_MS]
        for i in range(1, len(trail)):
            a, b = trail[i - 1], trail[i]
            if b["t"] - a["t"] > MAX_GAP_MS:
                continue
            age = (t_ms - b["t"]) / BALL_TRAIL_MS
            alpha = max(0.0, 0.75 - age)
            if alpha <= 0:
                continue
            overlay = frame.copy()
            cv2.line(
                overlay,
                (int(a["p"][0] * W), int(a["p"][1] * H)),
                (int(b["p"][0] * W), int(b["p"][1] * H)),
                ball_color,
                4 if ball_result else 3,
                cv2.LINE_AA,
            )
            cv2.addWeighted(overlay, alpha, frame, 1 - alpha, 0, frame)
        tip = point_at(ball_keys, t_ms)
        if tip:
            radius = 7 if ball_result else 5
            cv2.circle(frame, (int(tip[0] * W), int(tip[1] * H)), radius, ball_color, -1, cv2.LINE_AA)
            if ball_result:
                cv2.circle(frame, (int(tip[0] * W), int(tip[1] * H)), radius, WHITE, 1, cv2.LINE_AA)
        claimed = {s["player"] for s in sticky.values()}

        for cue in active:
            if any(s["player"] == cue["player"] for s in sticky.values()):
                continue
            want = cue.get("team") if cue.get("team") in ("BKN", "DET") else None
            best = None
            best_score = -1.0
            for d in drawn:
                if d["id"] in sticky:
                    continue
                sc = score_match(d["box"], d["area"], d["team"], want, tip)
                if sc > best_score:
                    best_score = sc
                    best = d
            if best:
                sticky[best["id"]] = {
                    "player": cue["player"],
                    "number": cue.get("number"),
                    "team": cue.get("team"),
                }
                claimed.add(cue["player"])

        for cue in unique_primary(cues):
            if cue["player"] in claimed:
                continue
            want = cue.get("team") if cue.get("team") in ("BKN", "DET") else None
            best = None
            best_score = -1.0
            for d in drawn:
                if d["id"] in sticky:
                    continue
                if want and d["team"] != want:
                    continue
                sc = score_match(d["box"], d["area"], d["team"], want, None)
                if sc > best_score:
                    best_score = sc
                    best = d
            if best and best["area"] > 0.012:
                sticky[best["id"]] = {
                    "player": cue["player"],
                    "number": cue.get("number"),
                    "team": cue.get("team"),
                }
                claimed.add(cue["player"])

        active_by = {c["player"]: c for c in active}
        for d in drawn:
            st = sticky.get(d["id"])
            if not st:
                continue
            ac = active_by.get(st["player"])
            result = cue_result(ac) if ac else None
            label = tag_label(st["player"], st.get("number"))
            draw_tag(
                frame,
                label,
                int(d["box"][0] * W),
                int(d["box"][1] * H),
                result,
                box_w=int(d["box"][2] * W),
            )

        # Make / miss callout chips (always fully in-frame).
        draw_callouts(frame, active)

        # Title chip
        title = clip.get("title", "")
        cv2.rectangle(frame, (12, 12), (12 + 8 + 9 * len(title), 36), (12, 12, 16), -1)
        cv2.putText(frame, title, (18, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.55, WHITE, 1, cv2.LINE_AA)

        frames.append(frame)

    cap.release()
    return frames


def ffmpeg_bin() -> str:
    import imageio_ffmpeg

    return imageio_ffmpeg.get_ffmpeg_exe()


def write_mp4(frames: list[np.ndarray], path: Path, fps: float = 60.0):
    """Single-pass H.264 encode via ffmpeg pipe — avoids lossy OpenCV mp4v round-trip."""
    import subprocess

    if not frames:
        raise SystemExit("No frames to write")
    h, w = frames[0].shape[:2]
    path.parent.mkdir(parents=True, exist_ok=True)

    # Native 60fps, high bitrate (CRF 14), full 1280 wide for smooth README playback.
    target_w = 1280
    target_h = int(round(h * (target_w / w) / 2) * 2)
    cmd = [
        ffmpeg_bin(),
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "bgr24",
        "-s",
        f"{w}x{h}",
        "-r",
        str(fps),
        "-i",
        "-",
        "-an",
        "-vf",
        f"scale={target_w}:{target_h}:flags=lanczos",
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-crf",
        "14",
        "-profile:v",
        "high",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        str(path),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    assert proc.stdin is not None
    try:
        for f in frames:
            if f.shape[0] != h or f.shape[1] != w:
                f = cv2.resize(f, (w, h))
            proc.stdin.write(np.ascontiguousarray(f).tobytes())
    finally:
        proc.stdin.close()
    err = proc.stderr.read() if proc.stderr else b""
    code = proc.wait()
    if code != 0:
        raise SystemExit(err.decode("utf-8", errors="replace")[-2000:])
    print(f"Wrote {path} ({path.stat().st_size / 1e6:.1f} MB, {len(frames)} frames @ {fps}fps, {target_w}x{target_h})")


def write_gif_segments(mp4: Path, path: Path, segments: list[tuple[float, float]]):
    """Smooth README preview — 24fps; concat miss + make so both marks are visible."""
    import subprocess

    inputs: list[str] = []
    for start_s, dur_s in segments:
        inputs.extend(["-ss", str(start_s), "-t", str(dur_s), "-i", str(mp4)])

    parts = []
    for i in range(len(segments)):
        parts.append(f"[{i}:v]fps=24,scale=720:-1:flags=lanczos,setpts=PTS-STARTPTS[v{i}]")
    concat_in = "".join(f"[v{i}]" for i in range(len(segments)))
    filt = (
        ";".join(parts)
        + f";{concat_in}concat=n={len(segments)}:v=1:a=0[v];"
        + "[v]split[s0][s1];[s0]palettegen=max_colors=96:stats_mode=diff[p];"
        + "[s1][p]paletteuse=dither=sierra2_4a"
    )
    cmd = [ffmpeg_bin(), "-y", *inputs, "-filter_complex", filt, str(path)]
    subprocess.run(cmd, check=True, capture_output=True)
    print(f"Wrote {path} ({path.stat().st_size / 1e6:.1f} MB)")


def main():
    reel = json.loads(REEL_PATH.read_text())
    pack = json.loads(DET_PATH.read_text())
    cues = json.loads(CUES_PATH.read_text())
    all_frames: list[np.ndarray] = []
    clip_starts: dict[str, float] = {}
    elapsed_s = 0.0
    out_fps = 60.0

    for clip in reel["clips"]:
        cid = clip["id"]
        det = pack["clips"][cid]
        clip_cues = cues.get(cid, [])
        print(f"Rendering clip {cid}…")
        # Keep source frame rate (60fps clips) for a smooth reel.
        frames = render_clip(clip, det, clip_cues, out_fps=out_fps)
        clip_starts[cid] = elapsed_s
        elapsed_s += len(frames) / out_fps
        all_frames.extend(frames)
        print(f"  {len(frames)} frames @{out_fps:.0f}fps ({len(frames)/out_fps:.1f}s)")

    write_mp4(all_frames, OUT_MP4, fps=out_fps)

    # GIF: miss (clip 4) then dunk make (clip 7) so both notations show clearly.
    miss_cue = next(c for c in cues.get("4", []) if cue_result(c) == "miss")
    dunk_cue = next(c for c in cues.get("7", []) if c.get("kind") == "DUNK")
    miss_abs = clip_starts["4"] + miss_cue["startMs"] / 1000.0
    dunk_abs = clip_starts["7"] + dunk_cue["startMs"] / 1000.0
    write_gif_segments(
        OUT_MP4,
        OUT_GIF,
        [
            (miss_abs + 0.15, 2.2),
            (dunk_abs + 0.2, 3.0),
        ],
    )


if __name__ == "__main__":
    main()
