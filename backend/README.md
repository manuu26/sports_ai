# Sports AI Backend

Node.js + Express + MongoDB backend for the Sports AI platform.

## Features

- ✅ User Authentication (JWT)
- ✅ Video Upload & Management
- ✅ AI Video Analysis Integration
- ✅ Rankings & Leaderboard
- ✅ Community Platform
- ✅ User Profiles & Follow System
- ✅ Gamification (Badges & Achievements)

## Setup

### Prerequisites
- Node.js 16+
- MongoDB (local or Atlas)
- npm or yarn
- Python 3.10+
- PyTorch

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Create `.env` file:**
Copy `.env.example` to `.env` and update with your configuration:
```bash
cp .env.example .env
```

3. **Configure environment variables:**
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/sports-ai
JWT_SECRET=your_secret_key_here
FACEFORENSICS_SERVICE_URL=http://127.0.0.1:8001/analyze
FFPP_MODEL_PATH=C:/Users/LENOVO/Downloads/ffpp_c23.pth
FFPP_THRESHOLD=0.5
PYTHON_EXECUTABLE=python
```

4. **Install Python inference dependencies:**
```bash
cd python_service
python -m pip install -r requirements.txt
```

5. **Run the FaceForensics++ FF++ C23 service:**

```bash
cd python_service
uvicorn app:app --host 0.0.0.0 --port 8001
```

The service uses `C:/Users/LENOVO/Downloads/ffpp_c23.pth` by default. If the Python service is not running, uploads are blocked with a clear moderation-service error instead of falling back to a mock detector.

### Running the Server

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm run build
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user

### Users
- `GET /api/users/profile` - Get current user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/:userId` - Get user by ID
- `POST /api/users/:userId/follow` - Follow user
- `POST /api/users/:userId/unfollow` - Unfollow user

### Videos
- `POST /api/videos` - Upload video
- `GET /api/videos` - Get all videos
- `GET /api/videos/:videoId` - Get video details
- `POST /api/videos/:videoId/like` - Like video
- `POST /api/videos/:videoId/unlike` - Unlike video
- `DELETE /api/videos/:videoId` - Delete video
- `GET /api/videos/user/:userId` - Get user videos

### Rankings
- `GET /api/rankings` - Get rankings
- `GET /api/rankings/user/:userId` - Get user ranking
- `GET /api/rankings/leaderboard` - Get leaderboard

### Community
- `POST /api/community` - Create post
- `GET /api/community` - Get posts
- `POST /api/community/:postId/like` - Like post
- `POST /api/community/:postId/unlike` - Unlike post
- `DELETE /api/community/:postId` - Delete post
- `POST /api/community/:postId/comment` - Add comment

## Database Models

- **User** - User profiles and authentication
- **Video** - Video uploads and analysis
- **Ranking** - User rankings and leaderboard
- **CommunityPost** - Social posts
- **Comment** - Comments on videos/posts
- **Badge** - Gamification badges

## Deployment

### Google Cloud / Firebase

1. Install Firebase CLI
2. Initialize Firebase project
3. Deploy to Cloud Run:
```bash
firebase deploy --only functions
```

### Using Docker

```bash
docker build -t sports-ai-backend .
docker run -p 5000:5000 sports-ai-backend
```

## Project Structure

```
src/
├── config/          # Configuration files (DB, Email, etc)
├── controllers/     # Route controllers
├── middleware/      # Express middleware
├── models/          # Database schemas
├── routes/          # API routes
├── utils/           # Utility functions
└── server.ts        # Main server file
```

## Next Steps

1. Set up MongoDB connection
2. Configure JWT secrets
3. Set up email service for notifications
4. Integrate AI video analysis service
5. Set up Firebase Storage for video hosting
6. Configure deployment on Google Cloud

## License

MIT
