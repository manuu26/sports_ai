# GitHub Repository Setup

## Suggested Repository

- Name: `sports-ai-deepfake-detection`
- Description: `Production-style AI sports platform with Firebase auth, MongoDB community features, admin tools, and FaceForensics++ video deepfake detection.`

## Topics

`nextjs`, `react`, `typescript`, `express`, `mongodb`, `firebase-auth`, `fastapi`, `python`, `deepfake-detection`, `faceforensics`, `computer-vision`, `sports-tech`, `ai`, `full-stack`

## Large Model Files

Model checkpoints are intentionally ignored by Git. For GitHub:

```bash
git lfs install
git lfs track "*.pth"
git lfs track "*.pt"
git lfs track "*.onnx"
git add .gitattributes
```

If the checkpoint cannot be shared publicly, keep it outside the repository and document `FFPP_MODEL_PATH` in the README or release notes.
