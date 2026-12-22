# SportsAI FaceForensics++ Service

FastAPI service for video deepfake detection with the pretrained FaceForensics++ FF++ C23 checkpoint.

## Requirements

- Python 3.10+
- PyTorch
- FastAPI
- OpenCV
- MediaPipe

## Install

```bash
python -m pip install -r requirements.txt
```

## Run

```bash
uvicorn app:app --host 0.0.0.0 --port 8001
```

The Node backend expects:

```env
FACEFORENSICS_SERVICE_URL=http://127.0.0.1:8001/analyze
FFPP_MODEL_PATH=C:/Users/LENOVO/Downloads/ffpp_c23.pth
FFPP_THRESHOLD=0.5
```

The service samples video frames, detects faces with MediaPipe Face Detection first and OpenCV Haar Cascade as a fallback, runs the FF++ Xception model on each face crop, averages fake probabilities, and returns Real or AI-generated with a confidence score.
