# Sports AI

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Sports AI is a production-style full-stack sports platform with video upload, community engagement, user profiles, admin moderation, notifications, rankings, and AI-assisted deepfake detection powered by a FaceForensics++ inference service.

## Project Motivation

Short-form sports videos are increasingly used for scouting, coaching, and community recognition. Sports AI combines a creator-style sports platform with authenticity checks so athletes, coaches, and administrators can review uploaded videos with stronger trust signals.

## Features

- Firebase authentication with backend token verification
- Athlete profiles, avatars, following, badges, and activity feeds
- Video upload, validation, likes, comments, and community feed
- FaceForensics++ deepfake detection workflow for uploaded videos
- Community posts with likes and comments
- Dashboard, rankings, leaderboard, notifications, and contact flow
- Admin dashboard, users, videos, reports, analytics, settings, activity, and moderation views
- MongoDB persistence with Mongoose models
- Email notification worker and configurable SMTP support

## Screenshots

Screenshots are tracked in [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md). Add final UI captures before publishing the repository.

## Architecture

```mermaid
flowchart LR
  Browser[Browser] --> Frontend[Next.js Frontend]
  Frontend --> Auth[Firebase Auth]
  Frontend --> Backend[Express API]
  Backend --> MongoDB[(MongoDB)]
  Backend --> Python[FastAPI FaceForensics++ Service]
  Python --> Model[FF++ C23 Xception Model]
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Technology Stack

Frontend:

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Zustand
- Firebase Web SDK
- Lucide React
- Playwright smoke tests

Backend:

- Node.js
- Express
- TypeScript
- Mongoose and MongoDB
- Firebase Admin SDK
- JWT compatibility support
- Multer uploads
- Nodemailer notifications

AI Model Service:

- Python
- FastAPI
- PyTorch
- OpenCV
- FaceForensics++ FF++ C23 Xception checkpoint

## Folder Structure

```text
sports_ai/
|-- src/
|   |-- app/                  # Next.js pages and route layouts
|   |-- components/           # Shared UI components
|   |-- contexts/             # Client state and auth context
|   |-- lib/                  # Frontend configuration helpers
|   `-- middleware.ts         # Route protection middleware
|-- backend/
|   |-- src/
|   |   |-- config/           # Environment, database, email, Firebase admin
|   |   |-- controllers/      # Request handlers
|   |   |-- middleware/       # Auth, uploads, and error handling
|   |   |-- models/           # MongoDB schemas
|   |   |-- routes/           # API routes
|   |   |-- utils/            # Deepfake, moderation, JWT, and validation utilities
|   |   `-- server.ts         # API entry point
|   |-- python_service/       # FastAPI deepfake detection service
|   `-- test/                 # Backend tests
|-- docs/                     # Architecture, API, screenshots, GitHub notes
|-- tests/                    # Frontend smoke tests
`-- public/                   # Static assets
```

## Deepfake Detection Workflow

1. The user uploads a sports video from the frontend.
2. The Express backend validates the file and stores upload metadata.
3. The backend calls the FastAPI FaceForensics++ service.
4. The Python service samples frames, detects faces, runs the Xception checkpoint, and returns a real/fake probability with confidence.
5. The backend saves the analysis result and routes uncertain or rejected content to moderation/admin workflows.

## Installation

Prerequisites:

- Node.js 20+
- npm
- Python 3.10+
- MongoDB local instance or MongoDB Atlas cluster
- Firebase project for authentication
- FaceForensics++ checkpoint file, for example `ffpp_c23.pth`

Clone and install frontend dependencies:

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
npm install
```

Install backend dependencies:

```bash
cd backend
npm install
```

Install Python inference dependencies:

```bash
cd python_service
python -m pip install -r requirements.txt
```

## Environment Variables

Create frontend env:

```bash
copy .env.example .env.local
```

Create backend env:

```bash
copy backend\.env.example backend\.env
```

Important variables:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Frontend API base URL |
| `NEXT_PUBLIC_FIREBASE_*` | Firebase web app configuration |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Legacy JWT signing secret |
| `FIREBASE_PROJECT_ID` | Firebase Admin project ID |
| `FIREBASE_CLIENT_EMAIL` | Firebase service account email |
| `FIREBASE_PRIVATE_KEY` | Firebase service account private key |
| `FACEFORENSICS_SERVICE_URL` | FastAPI analysis endpoint |
| `FFPP_MODEL_PATH` | Local path to the `.pth` model checkpoint |
| `SMTP_*` | Email notification configuration |

Never commit real `.env` files, API keys, database URIs, service-account JSON, or model checkpoints.

## Running the Application

Run MongoDB locally or configure MongoDB Atlas in `backend/.env`.

Start the Python AI service:

```bash
cd backend\python_service
uvicorn app:app --host 0.0.0.0 --port 8001
```

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:3000`.

## API Documentation

See [docs/API.md](docs/API.md). A Postman collection is also available at [sports_ai_api.postman_collection.json](sports_ai_api.postman_collection.json).

## Testing and Quality

Frontend:

```bash
npm run lint
npm run build
npm test
```

Backend:

```bash
cd backend
npm run lint
npm run build
npm test
```

## Large Model Files

Model checkpoints are ignored because `.pth` files are often too large for normal GitHub storage.

Use Git LFS:

```bash
git lfs install
git lfs track "*.pth"
git add .gitattributes
```

Or keep the checkpoint outside the repository and provide access instructions to collaborators. Configure the path with `FFPP_MODEL_PATH`.

## Future Improvements

- Add automated CI for frontend build, backend build, lint, and tests
- Add hosted object storage for production video uploads
- Add richer admin audit trails and moderation analytics
- Add screenshot assets to the documentation
- Add OpenAPI generation for backend routes
- Add Docker Compose profile for the Python inference service

## Contributors

- Sports AI contributors

## License

This project is licensed under the [MIT License](LICENSE).

## Acknowledgements

- FaceForensics++ research community
- Next.js, React, MongoDB, Firebase, FastAPI, and PyTorch ecosystems
