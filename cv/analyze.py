#!/usr/bin/env python3
"""
Run E-BARD YOLOv8n + ByteTrack over the opening-reel clips and write
fixtures/cv/opening-reel-detections.json for the browser overlay.

Classes in the E-BARD checkpoint: player, hoop, referee, ball.
Referees and weak/crowd boxes are dropped so the recording stays clean.
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CLIPS = [
    ROOT / "public" / "clips" / "2.mp4",
    ROOT / "public" / "clips" / "4.mp4",
    ROOT / "public" / "clips" / "7.mp4",
]
DEFAULT_WEIGHTS = ROOT / "cv" / "weights" / "BODD_yolov8n_0001.pt"
DEFAULT_OUT = ROOT / "fixtures" / "cv" / "opening-reel-detections.json"

# Hide boxes on broadcast chrome that looks bad in the take.
HIDE_RANGES = {
    "2": [(0, 1000)],  # records graphic
    "7": [(8400, 20_000)],  # Williams close-up
}

# E-BARD BODD_yolov8n names: {0: basketball, 1: hoop, 2: player, 3: referee}
CLASS_PLAYER = {"player", "2"}
CLASS_HOOP = {"hoop", "1"}
CLASS_REFEREE = {"referee", "3"}
CLASS_BALL = {"basketball", "ball", "0"}


def class_name(names: dict, cls_id: int) -> str:
    raw = names.get(cls_id, str(cls_id))
    return str(raw).strip().lower()


def should_keep_player(x1: float, y1: float, x2: float, y2: float, w: int, h: int, conf: float) -> bool:
    bw = (x2 - x1) / w
    bh = (y2 - y1) / h
    cy = ((y1 + y2) / 2) / h
    area = bw * bh
    if conf < 0.35:
        return False
    if area < 0.004 or area > 0.35:
        return False
    if bh < 0.08:
        return False
    # Crowd / bench sit high in the frame.
    if cy < 0.12 and bh < 0.18:
        return False
    return True


def keyframe_boxes(samples: list[tuple[int, list[float]]], step_ms: int = 200) -> list[dict]:
    """Downsample a dense track to ~step_ms keys. samples: (t_ms, [x,y,w,h])."""
    if not samples:
        return []
    samples = sorted(samples, key=lambda s: s[0])
    out: list[dict] = []
    last_t = -10_000
    for t, box in samples:
        if not out or t - last_t >= step_ms or t == samples[-1][0]:
            out.append({"t": int(t), "b": [round(v, 4) for v in box]})
            last_t = t
    return out


def keyframe_points(samples: list[tuple[int, list[float]]], step_ms: int = 80) -> list[dict]:
    if not samples:
        return []
    samples = sorted(samples, key=lambda s: s[0])
    out: list[dict] = []
    last_t = -10_000
    for t, pt in samples:
        if not out or t - last_t >= step_ms or t == samples[-1][0]:
            out.append({"t": int(t), "p": [round(v, 4) for v in pt]})
            last_t = t
    return out


def hidden(clip_id: str, t_ms: int) -> bool:
    for a, b in HIDE_RANGES.get(clip_id, []):
        if a <= t_ms <= b:
            return True
    return False


def analyze_clip(model, clip_path: Path, clip_id: str, stride: int = 2) -> dict:
    import cv2

    player_tracks: dict[str, list[tuple[int, list[float]]]] = defaultdict(list)
    hoop_samples: list[tuple[int, list[float]]] = []
    ball_samples: list[tuple[int, list[float]]] = []

    results = model.track(
        source=str(clip_path),
        imgsz=704,
        conf=0.25,
        iou=0.5,
        persist=True,
        tracker="bytetrack.yaml",
        stream=True,
        verbose=False,
        vid_stride=stride,
    )

    frame_idx = 0
    width = height = 0
    fps = 30.0

    # Prefer OpenCV metadata for timing when stream frames lack it.
    cap = cv2.VideoCapture(str(clip_path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 1280)
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 720)
    cap.release()

    for result in results:
        # vid_stride skips frames; approximate time from processed index * stride.
        t_ms = int((frame_idx * stride) * 1000 / fps)
        frame_idx += 1
        if hidden(clip_id, t_ms):
            continue
        if result.boxes is None or len(result.boxes) == 0:
            continue

        names = result.names or {}
        boxes = result.boxes
        xyxy = boxes.xyxy.cpu().tolist()
        confs = boxes.conf.cpu().tolist()
        clss = boxes.cls.cpu().tolist()
        ids = boxes.id.cpu().tolist() if boxes.id is not None else [None] * len(xyxy)

        # Collect players this frame, keep top 10 by confidence * area.
        frame_players: list[tuple[float, str, list[float]]] = []

        for box, conf, cls_id, track_id in zip(xyxy, confs, clss, ids):
            name = class_name(names, int(cls_id))
            x1, y1, x2, y2 = box
            nw = max(1e-6, (x2 - x1) / width)
            nh = max(1e-6, (y2 - y1) / height)
            nx = x1 / width
            ny = y1 / height

            if name in CLASS_REFEREE:
                continue
            if name in CLASS_HOOP and conf >= 0.45:
                hoop_samples.append((t_ms, [nx, ny, nw, nh]))
                continue
            if name in CLASS_BALL and conf >= 0.25:
                # Real basketballs are tiny in 720p; large "basketball" hits are FP.
                if nw < 0.045 and nh < 0.08 and nw * nh < 0.0025:
                    ball_samples.append((t_ms, [nx + nw / 2, ny + nh / 2]))
                continue
            if name in CLASS_PLAYER:
                if not should_keep_player(x1, y1, x2, y2, width, height, conf):
                    continue
                tid = f"t{int(track_id)}" if track_id is not None else f"p{len(frame_players)}"
                score = conf * nw * nh
                frame_players.append((score, tid, [nx, ny, nw, nh]))

        frame_players.sort(reverse=True, key=lambda x: x[0])
        for _, tid, boxn in frame_players[:10]:
            player_tracks[tid].append((t_ms, boxn))

    players = []
    for tid, samples in player_tracks.items():
        if len(samples) < 3:
            continue
        keys = keyframe_boxes(samples, step_ms=160)
        if len(keys) < 2:
            continue
        players.append(
            {
                "id": tid,
                "team": "",
                "number": "",
                "name": "",
                "keys": keys,
            }
        )

    # Prefer longer tracks first so the canvas draws stable people.
    players.sort(key=lambda p: len(p["keys"]), reverse=True)
    players = players[:14]

    ball_keys = keyframe_points(ball_samples, step_ms=70)
    # Require a short streak so a lone false ball does not flash.
    cleaned_ball: list[dict] = []
    for i, pt in enumerate(ball_keys):
        near = sum(1 for q in ball_keys if abs(q["t"] - pt["t"]) <= 250)
        if near >= 2:
            cleaned_ball.append(pt)

    hoop_keys = keyframe_boxes(hoop_samples, step_ms=400)
    duration_ms = int((frame_idx * stride) * 1000 / fps)

    return {
        "clipId": clip_id,
        "space": "normalized",
        "source": "e-bard-yolov8n+bytetrack",
        "window": {"startMs": 0, "endMs": max(duration_ms, 1)},
        "players": players,
        "hoop": {"keys": hoop_keys},
        "ball": {"keys": cleaned_ball},
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Track players and ball for the NBA scout reel")
    parser.add_argument("--weights", type=Path, default=DEFAULT_WEIGHTS)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--stride", type=int, default=2, help="Analyze every Nth frame")
    parser.add_argument("--clips", nargs="*", type=Path, default=DEFAULT_CLIPS)
    args = parser.parse_args()

    if not args.weights.exists():
        print(f"Missing weights at {args.weights}", file=sys.stderr)
        print("Download BODD_yolov8n_0001.pt into cv/weights/ (npm run setup does this).", file=sys.stderr)
        return 1

    missing = [p for p in args.clips if not p.exists()]
    if missing:
        print("Missing clips:", ", ".join(str(p) for p in missing), file=sys.stderr)
        print("Run npm run setup first.", file=sys.stderr)
        return 1

    try:
        from ultralytics import YOLO
    except ImportError:
        print("ultralytics is not installed. Run: python3 -m pip install -r cv/requirements.txt", file=sys.stderr)
        return 1

    print(f"Loading {args.weights} …")
    model = YOLO(str(args.weights))

    clips_out: dict[str, dict] = {}
    for clip_path in args.clips:
        clip_id = clip_path.stem
        print(f"Tracking clip {clip_id} ({clip_path.name}) …")
        clips_out[clip_id] = analyze_clip(model, clip_path, clip_id, stride=args.stride)
        n_players = len(clips_out[clip_id]["players"])
        n_ball = len(clips_out[clip_id]["ball"]["keys"])
        print(f"  -> {n_players} player tracks, {n_ball} ball points")

    payload = {
        "note": (
            "E-BARD YOLOv8n + ByteTrack tracks for the opening reel. "
            "Boxes are normalized top-left [x,y,w,h]. Referees and weak/crowd "
            "detections are filtered. Close-up and graphic ranges hide overlays."
        ),
        "model": "GabrieleGiudici/E-BARD-detection-models BODD_yolov8n_0001.pt",
        "clips": clips_out,
    }

    # Backward-compatible top-level view of clip 7 for older readers.
    if "7" in clips_out:
        payload.update({k: v for k, v in clips_out["7"].items() if k != "source"})

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, indent=2) + "\n")
    print(f"Wrote {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
