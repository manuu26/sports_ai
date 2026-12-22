import os
import logging
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Iterable

import cv2
import numpy as np
import torch
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from PIL import Image
from torchvision import transforms
import xception_model
from xception_model import DeepfakeXception, Xception

try:
    import mediapipe as mp
except ImportError:
    mp = None

DEFAULT_MODEL_PATH = r"C:\Users\LENOVO\Downloads\ffpp_c23.pth"
MODEL_PATH = Path(os.getenv("FFPP_MODEL_PATH", DEFAULT_MODEL_PATH))
THRESHOLD = float(os.getenv("FFPP_THRESHOLD", "0.5"))
MAX_FRAMES = int(os.getenv("FFPP_MAX_FRAMES", "16"))
MAX_FACES_PER_FRAME = int(os.getenv("FFPP_MAX_FACES_PER_FRAME", "4"))
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
POSE_MAX_FRAMES = int(os.getenv("POSE_MAX_FRAMES", "48"))
REAL_CLASS_INDEX = 1
FAKE_CLASS_INDEX = 0
PREPROCESSING_DESCRIPTION = "RGB Resize(299,299) ToTensor() Normalize(mean=[0.5,0.5,0.5], std=[0.5,0.5,0.5])"
logger = logging.getLogger("uvicorn.error")


def _state_dict_from_checkpoint(checkpoint):
    if not isinstance(checkpoint, dict):
        return checkpoint

    for key in ("state_dict", "model_state_dict", "model", "net", "network"):
        value = checkpoint.get(key)
        if isinstance(value, dict):
            return value

    if checkpoint and all(isinstance(key, str) for key in checkpoint.keys()):
        return checkpoint

    return checkpoint


def _normalize_state_dict_keys(state_dict: dict[str, torch.Tensor]) -> dict[str, torch.Tensor]:
    normalized = {}
    prefixes = ("module.", "model.module.")

    for key, value in state_dict.items():
        next_key = key
        changed = True
        while changed:
            changed = False
            for prefix in prefixes:
                if next_key.startswith(prefix):
                    next_key = next_key[len(prefix):]
                    changed = True
        normalized[next_key] = value

    return normalized


def _candidate_state_dicts(state_dict: dict[str, torch.Tensor]) -> Iterable[dict[str, torch.Tensor]]:
    normalized = _normalize_state_dict_keys(state_dict)
    yield normalized

    if not all(key.startswith("model.") for key in normalized.keys()):
        yield {f"model.{key}" if not key.startswith("model.") else key: value for key, value in normalized.items()}

    if any(key.startswith("model.") for key in normalized.keys()):
        yield {key.removeprefix("model."): value for key, value in normalized.items()}


def _matching_tensor_count(model: torch.nn.Module, state_dict: dict[str, torch.Tensor]) -> int:
    model_state = model.state_dict()
    return sum(
        1
        for key, value in state_dict.items()
        if key in model_state and tuple(model_state[key].shape) == tuple(value.shape)
    )


def _print_checkpoint_compatibility_diagnostic(
    model: torch.nn.Module,
    state_dict: dict[str, torch.Tensor],
    incompatible,
) -> None:
    final_classifier_name = "unknown"
    final_classifier = None
    for name, module in model.named_modules():
        if isinstance(module, torch.nn.Linear):
            final_classifier_name = name
            final_classifier = module

    model_state = model.state_dict()
    matching_keys = [
        key
        for key, value in state_dict.items()
        if key in model_state and tuple(model_state[key].shape) == tuple(value.shape)
    ]
    all_checkpoint_keys_match = len(matching_keys) == len(state_dict)

    print("=== FFPP_CHECKPOINT_COMPATIBILITY START ===", flush=True)
    print(f"model_type={type(model)}", flush=True)
    print(f"model_parameter_count={sum(parameter.numel() for parameter in model.parameters())}", flush=True)
    print(f"final_classifier_layer_name={final_classifier_name}", flush=True)
    if final_classifier is not None:
        print(f"final_classifier_input_features={final_classifier.in_features}", flush=True)
        print(f"final_classifier_output_features={final_classifier.out_features}", flush=True)
        print(f"final_classifier_weight_shape={tuple(final_classifier.weight.shape)}", flush=True)
        print(
            f"final_classifier_bias_shape={tuple(final_classifier.bias.shape) if final_classifier.bias is not None else None}",
            flush=True,
        )
    else:
        print("final_classifier_input_features=None", flush=True)
        print("final_classifier_output_features=None", flush=True)
        print("final_classifier_weight_shape=None", flush=True)
        print("final_classifier_bias_shape=None", flush=True)
    print(f"first_10_state_dict_keys={list(state_dict.keys())[:10]}", flush=True)
    print(f"last_10_state_dict_keys={list(state_dict.keys())[-10:]}", flush=True)
    print(f"all_checkpoint_keys_match_instantiated_model={all_checkpoint_keys_match}", flush=True)
    print(f"missing_keys_count={len(incompatible.missing_keys)}", flush=True)
    print(f"missing_keys={list(incompatible.missing_keys)}", flush=True)
    print(f"unexpected_keys_count={len(incompatible.unexpected_keys)}", flush=True)
    print(f"unexpected_keys={list(incompatible.unexpected_keys)}", flush=True)
    print("=== FFPP_CHECKPOINT_COMPATIBILITY END ===", flush=True)


def _print_architecture_comparison_diagnostic(model: torch.nn.Module) -> None:
    final_classifier_name = "unknown"
    final_classifier = None
    for name, module in model.named_modules():
        if isinstance(module, torch.nn.Linear):
            final_classifier_name = name
            final_classifier = module

    was_training = model.training
    model.eval()
    with torch.no_grad():
        dummy_input = torch.zeros(1, 3, 299, 299, device=DEVICE)
        dummy_output = model(dummy_input)

    if was_training:
        model.train()

    print("=== FFPP_ARCHITECTURE_COMPARISON START ===", flush=True)
    print("complete_model_architecture=", flush=True)
    print(model, flush=True)
    print(f"final_classifier_name={final_classifier_name}", flush=True)
    print(f"final_classifier_definition={final_classifier}", flush=True)
    print(f"model_parameter_count={sum(parameter.numel() for parameter in model.parameters())}", flush=True)
    print("expected_input_image_size=(1, 3, 299, 299)", flush=True)
    print(f"dummy_output_shape={tuple(dummy_output.shape)}", flush=True)
    print(f"dummy_output_logits={dummy_output.detach().cpu().reshape(-1).tolist()}", flush=True)
    print(f"xception_import_path={Path(xception_model.__file__).resolve()}", flush=True)
    print(f"xception_class_module={Xception.__module__}", flush=True)
    print(f"xception_class_name={Xception.__name__}", flush=True)
    print("=== FFPP_ARCHITECTURE_COMPARISON END ===", flush=True)


def _load_model_from_checkpoint() -> torch.nn.Module:
    if not MODEL_PATH.exists():
        raise RuntimeError(f"FF++ model file not found: {MODEL_PATH}")

    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=True)
    state_dict = _state_dict_from_checkpoint(checkpoint)
    if not isinstance(state_dict, dict):
        raise RuntimeError("FF++ checkpoint does not contain a PyTorch state_dict")

    best_error = "No compatible FF++ Xception weights found in checkpoint"
    for model in (DeepfakeXception(), Xception(num_classes=2)):
        for candidate in _candidate_state_dicts(state_dict):
            if _matching_tensor_count(model, candidate) < 100:
                continue

            incompatible = model.load_state_dict(candidate, strict=False)
            if len(incompatible.missing_keys) < 10:
                _print_checkpoint_compatibility_diagnostic(model, candidate, incompatible)
                _print_architecture_comparison_diagnostic(model)
                return model

            best_error = (
                "FF++ checkpoint partially loaded but missed expected layers: "
                f"{', '.join(incompatible.missing_keys[:5])}"
            )

    raise RuntimeError(best_error)


@asynccontextmanager
async def lifespan(app: FastAPI):
    model = _load_model_from_checkpoint()
    model.to(DEVICE)
    model.eval()

    face_cascade_path = Path(cv2.data.haarcascades) / "haarcascade_frontalface_default.xml"
    face_cascade = cv2.CascadeClassifier(str(face_cascade_path))
    if face_cascade.empty():
        raise RuntimeError(f"OpenCV face cascade could not be loaded: {face_cascade_path}")

    app.state.model = model
    app.state.face_cascade = face_cascade
    yield


app = FastAPI(title="SportsAI FaceForensics++ FF++ C23 Service", lifespan=lifespan)


@app.get("/health")
async def health():
    return {
        "ok": True,
        "provider": "faceforensics-ffpp-c23",
        "model": MODEL_PATH.name,
        "device": str(DEVICE),
        "modelLoaded": getattr(app.state, "model", None) is not None,
        "threshold": THRESHOLD,
    }


def _sample_video_frames(video_path: str, max_frames: int) -> list[np.ndarray]:
    capture = cv2.VideoCapture(video_path)
    if not capture.isOpened():
        raise HTTPException(status_code=400, detail="Uploaded file could not be opened as a video")

    frame_count = int(capture.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    frames: list[np.ndarray] = []

    try:
        if frame_count > 0:
            sample_count = min(max_frames, frame_count)
            indices = np.linspace(0, frame_count - 1, sample_count, dtype=int)
            for index in indices:
                capture.set(cv2.CAP_PROP_POS_FRAMES, int(index))
                ok, frame_bgr = capture.read()
                if ok and frame_bgr is not None:
                    frames.append(cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB))
        else:
            current = 0
            step = 15
            while len(frames) < max_frames:
                ok, frame_bgr = capture.read()
                if not ok or frame_bgr is None:
                    break
                if current % step == 0:
                    frames.append(cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB))
                current += 1
    finally:
        capture.release()

    return frames


def _crop_to_image(frame_rgb: np.ndarray, box: tuple[int, int, int, int]) -> Image.Image | None:
    height, width = frame_rgb.shape[:2]
    x, y, face_width, face_height = box
    center_x = int(x) + int(face_width) / 2
    center_y = int(y) + int(face_height) / 2
    size_bb = int(max(int(face_width), int(face_height)) * 1.3)
    half_size = size_bb / 2
    x1 = max(0, int(center_x - half_size))
    y1 = max(0, int(center_y - half_size))
    x2 = min(width, int(center_x + half_size))
    y2 = min(height, int(center_y + half_size))
    crop = frame_rgb[y1:y2, x1:x2]
    if crop.size:
        return Image.fromarray(crop).convert("RGB")

    return None


def _crop_faces_with_haar(frame_rgb: np.ndarray, face_cascade: cv2.CascadeClassifier) -> list[Image.Image]:
    detections = []
    detection_scale = 1.0
    for scale in (1.0, 2.0):
        detection_frame = frame_rgb
        if scale != 1.0:
            detection_frame = cv2.resize(
                frame_rgb,
                None,
                fx=scale,
                fy=scale,
                interpolation=cv2.INTER_CUBIC,
            )

        gray = cv2.cvtColor(detection_frame, cv2.COLOR_RGB2GRAY)
        gray = cv2.equalizeHist(gray)
        detections = face_cascade.detectMultiScale(
            gray,
            scaleFactor=1.05,
            minNeighbors=3,
            minSize=(20, 20),
        )
        if len(detections) > 0:
            detection_scale = scale
            break

    if len(detections) == 0:
        return []

    faces = sorted(detections, key=lambda box: int(box[2]) * int(box[3]), reverse=True)
    crops: list[Image.Image] = []

    for face in faces[:MAX_FACES_PER_FRAME]:
        x, y, face_width, face_height = face
        box = (
            int(x / detection_scale),
            int(y / detection_scale),
            int(face_width / detection_scale),
            int(face_height / detection_scale),
        )
        crop = _crop_to_image(frame_rgb, box)
        if crop is not None:
            crops.append(crop)

    return crops


def _crop_faces(frame_rgb: np.ndarray, face_cascade: cv2.CascadeClassifier) -> tuple[list[Image.Image], str]:
    crops = _crop_faces_with_haar(frame_rgb, face_cascade)
    if crops:
        return crops, "opencv-haar"

    return [], "none"


def _preprocess_face(image: Image.Image) -> torch.Tensor:
    transform = transforms.Compose([
        transforms.Resize((299, 299)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5]),
    ])
    return transform(image).unsqueeze(0)


def _fake_probability(logits: torch.Tensor) -> float:
    if logits.ndim == 2 and logits.shape[1] == 2:
        return float(torch.softmax(logits, dim=1)[0, FAKE_CLASS_INDEX].item())

    return float(torch.sigmoid(logits).reshape(-1)[0].item())


def _class_probabilities(logits: torch.Tensor) -> dict[str, float]:
    if logits.ndim == 2 and logits.shape[1] == 2:
        probabilities = torch.softmax(logits, dim=1)[0]
        return {
            "real": float(probabilities[REAL_CLASS_INDEX].item()),
            "fake": float(probabilities[FAKE_CLASS_INDEX].item()),
        }

    fake = float(torch.sigmoid(logits).reshape(-1)[0].item())
    return {"real": 1.0 - fake, "fake": fake}


def _angle(a, b, c) -> float:
    a_vec = np.array([a.x, a.y])
    b_vec = np.array([b.x, b.y])
    c_vec = np.array([c.x, c.y])
    ba = a_vec - b_vec
    bc = c_vec - b_vec
    denominator = np.linalg.norm(ba) * np.linalg.norm(bc)
    if denominator == 0:
        return 0.0
    cosine = np.clip(np.dot(ba, bc) / denominator, -1.0, 1.0)
    return float(np.degrees(np.arccos(cosine)))


def _quality_label(score: float, low: str, high: str) -> str:
    return high if score >= 72 else low


def _count_reps(values: list[float], threshold: float) -> int:
    if len(values) < 3:
        return 0

    reps = 0
    above = values[0] > threshold
    for value in values[1:]:
        next_above = value > threshold
        if above and not next_above:
            reps += 1
        above = next_above
    return reps


def _analyze_pose_with_mediapipe(frames: list[np.ndarray], sport: str) -> dict:
    if mp is None or not hasattr(mp, "solutions"):
        return _analyze_motion_fallback(frames, sport, "opencv-motion-fallback-v1")

    pose = mp.solutions.pose.Pose(
        static_image_mode=False,
        model_complexity=1,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    )
    landmarks_enum = mp.solutions.pose.PoseLandmark
    elbow_angles: list[float] = []
    knee_angles: list[float] = []
    hip_centers: list[tuple[float, float]] = []
    ankle_spread: list[float] = []
    shoulder_tilt: list[float] = []
    pose_frames = 0

    try:
        for frame in frames:
            result = pose.process(frame)
            if not result.pose_landmarks:
                continue

            points = result.pose_landmarks.landmark
            left_shoulder = points[landmarks_enum.LEFT_SHOULDER]
            right_shoulder = points[landmarks_enum.RIGHT_SHOULDER]
            left_elbow = points[landmarks_enum.LEFT_ELBOW]
            right_elbow = points[landmarks_enum.RIGHT_ELBOW]
            left_wrist = points[landmarks_enum.LEFT_WRIST]
            right_wrist = points[landmarks_enum.RIGHT_WRIST]
            left_hip = points[landmarks_enum.LEFT_HIP]
            right_hip = points[landmarks_enum.RIGHT_HIP]
            left_knee = points[landmarks_enum.LEFT_KNEE]
            right_knee = points[landmarks_enum.RIGHT_KNEE]
            left_ankle = points[landmarks_enum.LEFT_ANKLE]
            right_ankle = points[landmarks_enum.RIGHT_ANKLE]

            pose_frames += 1
            elbow_angles.append(
                np.mean([
                    _angle(left_shoulder, left_elbow, left_wrist),
                    _angle(right_shoulder, right_elbow, right_wrist),
                ])
            )
            knee_angles.append(
                np.mean([
                    _angle(left_hip, left_knee, left_ankle),
                    _angle(right_hip, right_knee, right_ankle),
                ])
            )
            hip_centers.append(((left_hip.x + right_hip.x) / 2, (left_hip.y + right_hip.y) / 2))
            ankle_spread.append(abs(left_ankle.x - right_ankle.x))
            shoulder_tilt.append(abs(left_shoulder.y - right_shoulder.y))
    finally:
        pose.close()

    if pose_frames == 0:
        return _analyze_motion_fallback(frames, sport, "opencv-no-pose-fallback-v1")

    avg_elbow = float(np.mean(elbow_angles))
    avg_knee = float(np.mean(knee_angles))
    elbow_variation = float(np.std(elbow_angles))
    knee_variation = float(np.std(knee_angles))
    footwork_range = float(np.ptp(ankle_spread)) if ankle_spread else 0.0
    balance_tilt = float(np.mean(shoulder_tilt)) if shoulder_tilt else 0.0
    hip_motion = float(np.mean([
        np.linalg.norm(np.array(hip_centers[index]) - np.array(hip_centers[index - 1]))
        for index in range(1, len(hip_centers))
    ])) if len(hip_centers) > 1 else 0.0

    posture_score = int(np.clip(92 - balance_tilt * 260 - max(0, 145 - avg_knee) * 0.25, 35, 96))
    movement_score = int(np.clip(60 + footwork_range * 240 + hip_motion * 420, 35, 96))
    timing_score = int(np.clip(94 - elbow_variation * 0.55 - knee_variation * 0.45, 35, 96))
    reps = max(_count_reps(elbow_angles, avg_elbow), _count_reps(knee_angles, avg_knee))

    findings = []
    if avg_elbow < 90:
        findings.append("Elbow too low through the action. Keep the elbow lifted during the skill phase.")
    else:
        findings.append("Elbow position is usable through most checked frames.")

    if movement_score < 72:
        findings.append("Footwork needs improvement. Stay lighter on the feet between repetitions.")
    else:
        findings.append("Footwork shows active movement and enough base adjustment.")

    if posture_score < 72:
        findings.append("Posture drops under load. Keep hips and shoulders more stacked.")
    else:
        findings.append("Posture and balance stay stable in the sampled movement.")

    if timing_score < 72:
        findings.append("Timing varies between repetitions. Reduce speed and rebuild rhythm.")
    else:
        findings.append("Timing is consistent across the sampled reps.")

    score = int(np.mean([posture_score, movement_score, timing_score]))
    return {
        "score": score,
        "feedback": f"{sport or 'Sport'} pose analysis completed with {pose_frames} pose frames checked.",
        "postureScore": posture_score,
        "movementScore": movement_score,
        "timingScore": timing_score,
        "framesAnalyzed": len(frames),
        "poseFramesAnalyzed": pose_frames,
        "repsDetected": reps,
        "keyFindings": findings,
        "recommendations": [
            "Keep the full body visible from head to feet.",
            "Record one skill at a time for cleaner timing and rep detection.",
            "Use the feedback items as drill cues for the next session.",
        ],
        "modelVersion": "mediapipe-pose-v1",
        "metrics": {
            "elbowPosition": _quality_label(avg_elbow, "Elbow too low", "Good elbow height"),
            "footwork": _quality_label(movement_score, "Needs improvement", "Active"),
            "balance": _quality_label(posture_score, "Unsteady", "Stable"),
            "tempo": _quality_label(timing_score, "Inconsistent", "Consistent"),
        },
    }


def _analyze_motion_fallback(frames: list[np.ndarray], sport: str, model_version: str) -> dict:
    if len(frames) < 2:
        score = 55
        motion = 0.0
        tempo_variation = 1.0
    else:
        diffs = []
        for index in range(1, len(frames)):
            previous = cv2.cvtColor(frames[index - 1], cv2.COLOR_RGB2GRAY)
            current = cv2.cvtColor(frames[index], cv2.COLOR_RGB2GRAY)
            diffs.append(float(np.mean(cv2.absdiff(previous, current))) / 255.0)
        motion = float(np.mean(diffs))
        tempo_variation = float(np.std(diffs))
        score = int(np.clip(55 + motion * 180 - tempo_variation * 120, 35, 84))

    posture_score = int(np.clip(score + 4, 35, 86))
    movement_score = int(np.clip(score + motion * 80, 35, 86))
    timing_score = int(np.clip(score - tempo_variation * 100, 35, 86))
    return {
        "score": int(np.mean([posture_score, movement_score, timing_score])),
        "feedback": f"{sport or 'Sport'} motion analysis completed. Install MediaPipe for joint-level pose landmarks.",
        "postureScore": posture_score,
        "movementScore": movement_score,
        "timingScore": timing_score,
        "framesAnalyzed": len(frames),
        "poseFramesAnalyzed": 0,
        "repsDetected": 0,
        "keyFindings": [
            "Pose landmarks were unavailable, so motion-based analysis was used.",
            "Footwork needs improvement if the athlete is not fully visible or motion is uneven.",
            "Use a full-body camera angle for elbow, knee, and balance checks.",
        ],
        "recommendations": [
            "Install MediaPipe in the Python service for joint-level form checks.",
            "Record with the athlete centered and fully visible.",
            "Keep the drill length long enough to include repeated movement cycles.",
        ],
        "modelVersion": model_version,
        "metrics": {
            "elbowPosition": "Needs pose landmarks",
            "footwork": _quality_label(movement_score, "Needs improvement", "Active"),
            "balance": _quality_label(posture_score, "Needs full-body view", "Stable"),
            "tempo": _quality_label(timing_score, "Inconsistent", "Consistent"),
        },
    }


@app.post("/analyze")
async def analyze_video(file: UploadFile = File(...)):
    suffix = os.path.splitext(file.filename or "upload.mp4")[-1] or ".mp4"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    try:
        frames = _sample_video_frames(tmp_path, MAX_FRAMES)
        if not frames:
            raise HTTPException(status_code=400, detail="No frames could be extracted from the uploaded video")

        face_cascade = app.state.face_cascade
        face_crops: list[Image.Image] = []
        frames_with_faces = 0
        detector_counts = {"opencv-haar": 0}
        for frame in frames:
            crops, detector_name = _crop_faces(frame, face_cascade)
            if crops:
                frames_with_faces += 1
                face_crops.extend(crops)
                detector_counts[detector_name] += 1

        if not face_crops:
            logger.info(
                "FF++ analyze sampled_frames=%s frames_with_faces=0 faces_analyzed=0 detector=none",
                len(frames),
            )
            raise HTTPException(status_code=400, detail="No faces were detected in the uploaded video")

        model = app.state.model
        scores = []
        diagnostic_faces = []
        diagnostic_logits = []
        with torch.no_grad():
            for face in face_crops:
                tensor = _preprocess_face(face).to(DEVICE)
                logits = model(tensor)
                scores.append(_fake_probability(logits))
                if len(diagnostic_logits) < 5:
                    diagnostic_logits.append(logits.detach().cpu().reshape(-1).tolist())
                if len(diagnostic_faces) < 5:
                    diagnostic_faces.append({
                        "logits": logits.detach().cpu().reshape(-1).tolist(),
                        "probabilities": _class_probabilities(logits),
                    })

        print("=== FFPP_DIAGNOSTIC START ===", flush=True)
        print(f"faces_count={len(scores)}", flush=True)

        if scores:
            print(f"score_min={min(scores):.6f}", flush=True)
            print(f"score_max={max(scores):.6f}", flush=True)
            print(f"score_mean={sum(scores)/len(scores):.6f}", flush=True)
            print(f"first_scores={[round(float(x), 6) for x in scores[:10]]}", flush=True)

        if diagnostic_logits:
            print(f"first_logits={diagnostic_logits[:5]}", flush=True)

        print("=== FFPP_DIAGNOSTIC END ===", flush=True)

        detector_summary = ",".join(
            f"{detector}:{count}" for detector, count in detector_counts.items() if count > 0
        )
        logger.info(
            "FF++ analyze sampled_frames=%s frames_with_faces=%s faces_analyzed=%s detector=%s xception_inference=true",
            len(frames),
            frames_with_faces,
            len(face_crops),
            detector_summary or "none",
        )

        video_score = float(np.median(scores))
        logger.info(
            "FFPP_DIAGNOSTIC preprocessing=%s class_mapping=real:%s,fake:%s first_5_faces=%s "
            "aggregation=median final_aggregation_value=%s",
            PREPROCESSING_DESCRIPTION,
            REAL_CLASS_INDEX,
            FAKE_CLASS_INDEX,
            diagnostic_faces,
            video_score,
        )
        prediction = "fake" if video_score >= THRESHOLD else "genuine"
        confidence = round(max(video_score, 1.0 - video_score), 4)

        return {
            "allowed": prediction == "genuine",
            "classification": "AI-generated" if prediction == "fake" else "Real",
            "prediction": prediction,
            "confidenceScore": confidence,
            "score": round(video_score, 4),
            "provider": "faceforensics-ffpp-c23",
            "modelVersion": MODEL_PATH.name,
            "framesAnalyzed": len(frames),
            "framesWithFaces": frames_with_faces,
            "facesAnalyzed": len(face_crops),
            "threshold": THRESHOLD,
        }
    finally:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass


@app.post("/sports/analyze")
async def analyze_sports_video(file: UploadFile = File(...), sport: str = Form("Sport")):
    suffix = os.path.splitext(file.filename or "upload.mp4")[-1] or ".mp4"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    try:
        frames = _sample_video_frames(tmp_path, POSE_MAX_FRAMES)
        if not frames:
            raise HTTPException(status_code=400, detail="No frames could be extracted from the uploaded video")

        return _analyze_pose_with_mediapipe(frames, sport)
    finally:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
