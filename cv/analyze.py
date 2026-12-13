#!/usr/bin/env python3
"""
cv/analyze.py - SKELETON (documented next step, not run by the MVP).

Goal: replace the hand-tuned overlay in fixtures/cv/opening-reel-detections.json
with real tracks from the E-BARD fine-tuned YOLOv8n detector plus ByteTrack.

The MVP ships a curated overlay for the dunk window of clip 7 so the recording
looks clean without a GPU or model download. This script is how a detector would
produce that overlay instead.

Next-step setup:

    python3 -m venv cv/.venv
    source cv/.venv/bin/activate
    pip install ultralytics opencv-python-headless
    # weights (CC BY 4.0), ~6 MB:
    #   https://huggingface.co/GabrieleGiudici/E-BARD-detection-models/resolve/main/BODD_yolov8n_0001.pt
    python cv/analyze.py --clip public/clips/7.mp4 --weights BODD_yolov8n_0001.pt

Intended pipeline:

    from ultralytics import YOLO
    model = YOLO(weights)                      # classes: player, hoop, referee, ball
    results = model.track(
        source=clip,
        imgsz=704,
        conf=0.25,
        persist=True,
        tracker="bytetrack.yaml",
        stream=True,
    )
    # For each frame: collect boxes, normalize to [x, y, w, h] top-left,
    # keep <= 10 players, drop referees, smooth with an EMA, and keyframe
    # the result into the same JSON schema this project already renders.

This file intentionally does nothing when executed, so the MVP never blocks on
Python, a model download, or a GPU.
"""

import sys


def main() -> int:
    print(
        "cv/analyze.py is a skeleton. The MVP uses the curated overlay in "
        "fixtures/cv/opening-reel-detections.json. See the module docstring "
        "for the YOLOv8n + ByteTrack next step."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
