# Moderation and AI Model Change Tracker

This document tracks the implementation work done for content authenticity and moderation in the Sports AI project.

## Purpose
Keep a clear history of:
- moderation feature implementations
- AI/deepfake detection integrations
- configuration changes
- model or provider updates
- rollout milestones

## 1. Implemented Features

### Video Upload Moderation
- Added a server-side moderation gate before video uploads are accepted.
- Enforced an original-content declaration from the uploader.
- Integrated a deepfake-risk evaluation step into the upload flow.
- Stored moderation metadata on each uploaded video.
- Added a review endpoint for flagged or suspicious uploads.
- Wired a TensorFlow-compatible EfficientNet inference path for real model-based scoring when a model file is available.
- Surfaced moderation score, status, provider, reason, and frame-count details in the upload UI.

### Backend Components Added/Updated
- [backend/src/controllers/videoController.ts](backend/src/controllers/videoController.ts)
- [backend/src/utils/deepfakeService.ts](backend/src/utils/deepfakeService.ts)
- [backend/src/utils/videoModeration.ts](backend/src/utils/videoModeration.ts)
- [backend/src/models/Video.ts](backend/src/models/Video.ts)
- [backend/src/routes/videoRoutes.ts](backend/src/routes/videoRoutes.ts)
- [backend/src/scripts/efficientnet_infer.py](backend/src/scripts/efficientnet_infer.py)
- [backend/.env.example](backend/.env.example)
- [src/app/upload/page.tsx](src/app/upload/page.tsx)

## 2. Verification Status
- Backend build verified successfully with:
  - `npm run build`
- Backend tests verified successfully with:
  - `npm test`
- Result: 12 tests passed, 0 failed
- Latest integration: TensorFlow-backed EfficientNet-B4 inference now runs through the upload moderation path for DeepfakeBench-style genuine/fake classification, with a valid image fallback for environments without ffmpeg.

## 3. Configuration Added
The following environment variables are now supported for moderation:
- `ENFORCE_ORIGINAL_CONTENT`
- `DEEPFAKE_PROVIDER_URL`
- `DEEPFAKE_PROVIDER_API_KEY`
- `DEEPFAKE_THRESHOLD`
- `EFFICIENTNET_MODEL_PATH`
- `EFFICIENTNET_THRESHOLD`
- `EFFICIENTNET_FRAMEWORK`
- `PYTHON_EXECUTABLE`

## 4. Moderation Decision Flow
1. User uploads a video.
2. Backend checks whether the content is marked as AI-generated or synthetic.
3. Backend requires confirmation that content is original.
4. Backend runs a deepfake-risk evaluation if a provider is configured.
5. The result is stored in the video's moderation metadata.
6. Flagged content can be reviewed through the moderation review endpoint.

## 5. Future Change Tracking Template
When AI models or moderation providers change, record them here using this format:

### [Date] - [Change Description]
- Provider/model name:
- Version or model ID:
- Reason for change:
- Impact on accuracy or behavior:
- Rollback plan:

## 6. Example History Entry
### 2026-07-25 - Initial moderation pipeline implemented
- Provider/model name: Custom provider hook / local moderation policy
- Version or model ID: N/A
- Reason for change: Added initial upload authenticity checks
- Impact on accuracy or behavior: Blocks clearly suspicious uploads and stores review metadata
- Rollback plan: Disable `ENFORCE_ORIGINAL_CONTENT` and remove provider config
