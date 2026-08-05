# Architecture

```mermaid
flowchart LR
  User[User Browser] --> Next[Next.js Frontend]
  Next --> Firebase[Firebase Auth]
  Next --> API[Express API]
  API --> Mongo[(MongoDB)]
  API --> Uploads[Local Upload Storage]
  API --> Python[FastAPI FaceForensics++ Service]
  Python --> Model[FF++ C23 Xception Checkpoint]
  API --> Email[SMTP Notifications]
```

## Runtime Services

- Frontend: Next.js App Router application in `src/app`.
- Backend API: Express TypeScript server in `backend/src`.
- Database: MongoDB via Mongoose models in `backend/src/models`.
- Authentication: Firebase ID tokens plus legacy JWT support.
- AI service: Python FastAPI service in `backend/python_service` using a FaceForensics++ Xception checkpoint.

## Notes

Large model files such as `.pth`, `.pt`, and `.onnx` are ignored by Git. Use Git LFS or document a private download location when sharing model checkpoints.
