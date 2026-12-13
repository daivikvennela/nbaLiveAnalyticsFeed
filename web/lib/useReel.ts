import { useCallback, useEffect, useRef, useState } from "react";
import type { Clip } from "./types";

export interface ReelController {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  index: number;
  clip: Clip;
  clipMs: number;
  playing: boolean;
  ended: boolean;
  muted: boolean;
  restart: () => void;
  togglePlay: () => void;
  toggleMute: () => void;
  seekTo: (clipId: string, ms: number) => void;
}

export function useReel(clips: Clip[]): ReelController {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [index, setIndex] = useState(0);
  const [clipMs, setClipMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(true);
  const pendingSeekMs = useRef<number | null>(null);

  const clip = clips[index];

  // Load the current clip, seek to its trim start (or a pending citation seek), and play.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.crossOrigin = "anonymous";
    v.src = clip.src;
    v.load();
    const onLoaded = () => {
      const seek = pendingSeekMs.current;
      pendingSeekMs.current = null;
      v.currentTime = (seek ?? clip.trimStartMs ?? 0) / 1000;
      void v.play().catch(() => undefined);
    };
    v.addEventListener("loadedmetadata", onLoaded, { once: true });
    return () => v.removeEventListener("loadedmetadata", onLoaded);
  }, [clip.src, clip.trimStartMs]);

  // Time ticker + clip advance.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    let raf = 0;
    const tick = () => {
      setClipMs(v.currentTime * 1000);
      raf = requestAnimationFrame(tick);
    };
    const onPlay = () => {
      setPlaying(true);
      setEnded(false);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    const onPause = () => {
      setPlaying(false);
      cancelAnimationFrame(raf);
    };
    const onEnded = () => {
      cancelAnimationFrame(raf);
      setIndex((i) => {
        if (i < clips.length - 1) return i + 1;
        setEnded(true);
        setPlaying(false);
        return i;
      });
    };
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("ended", onEnded);
    return () => {
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("ended", onEnded);
      cancelAnimationFrame(raf);
    };
  }, [clips.length]);

  const restart = useCallback(() => {
    setEnded(false);
    const v = videoRef.current;
    if (index !== 0) {
      setIndex(0);
    } else if (v) {
      v.currentTime = (clip.trimStartMs ?? 0) / 1000;
      void v.play().catch(() => undefined);
    }
  }, [index, clip.trimStartMs]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => undefined);
    else v.pause();
  }, []);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }, []);

  const seekTo = useCallback(
    (clipId: string, ms: number) => {
      const target = clips.findIndex((c) => c.id === clipId);
      if (target < 0) return;
      setEnded(false);
      const v = videoRef.current;
      if (target === index && v) {
        v.currentTime = ms / 1000;
        void v.play().catch(() => undefined);
      } else {
        pendingSeekMs.current = ms;
        setIndex(target);
      }
    },
    [clips, index],
  );

  return { videoRef, index, clip, clipMs, playing, ended, muted, restart, togglePlay, toggleMute, seekTo };
}
