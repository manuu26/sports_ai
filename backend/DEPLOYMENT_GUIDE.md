# Sports AI Backend - Complete Setup & Deployment Guide

## 📋 Table of Contents
1. [Local Development Setup](#local-development-setup)
2. [MongoDB Setup](#mongodb-setup)
3. [Environment Configuration](#environment-configuration)
4. [Running Locally](#running-locally)
5. [Google Cloud Deployment](#google-cloud-deployment)
6. [API Documentation](#api-documentation)
7. [Testing](#testing)

---

## Local Development Setup

### Prerequisites
- Node.js 16+ (Download from https://nodejs.org/)
- MongoDB 5+ (or MongoDB Atlas cloud account)
- Git
- Postman (optional, for API testing)

### Step 1: Install Dependencies

Navigate to the backend directory and install packages:

```bash
cd backend
npm install
```

This will install all required packages listed in `package.json`:
- Express.js - Web framework
- Mongoose - MongoDB ODM
- JWT - Authentication
- bcryptjs - Password hashing
- Multer - File uploads
- And more...

---

## MongoDB Setup

### Option A: Local MongoDB (Recommended for Development)

1. **Download MongoDB Community Edition:**
   - Windows: https://www.mongodb.com/try/download/community
   - Mac: `brew install mongodb-community`
   - Linux: Follow platform-specific instructions

2. **Start MongoDB Service:**

   **Windows:**
   ```bash
   mongod
   ```

   **Mac/Linux:**
   ```bash
   brew services start mongodb-community
   ```

3. **Verify Connection:**
   ```bash
   mongo
   ```

### Option B: MongoDB Atlas (Cloud)

1. **Create Account:**
   - Go to https://www.mongodb.com/cloud/atlas
   - Sign up for a free account
   - Create a new cluster (M0 Free Tier)

2. **Get Connection String:**
   - Click "Connect"
   - Choose "Connect your application"
   - Copy the connection string
   - Update MONGODB_URI in .env

   Example:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/sports-ai?retryWrites=true&w=majority
   ```

---

## Environment Configuration

### Create .env File

1. **Copy the example file:**
   ```bash
   cp .env.example .env
   ```

2. **Edit `.env` and set values:**

   ```env
   # Server
   PORT=5000
   NODE_ENV=development

   # Database
   MONGODB_URI=mongodb://localhost:27017/sports-ai
   # OR for MongoDB Atlas:
   # MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/sports-ai

   # JWT
   JWT_SECRET=your-super-secret-jwt-key-change-in-production
   JWT_EXPIRE=7d

   # File Upload
   MAX_FILE_SIZE=104857600
   UPLOAD_DIR=./uploads

   # Email (Optional - for notifications)
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASSWORD=your_app_password

   # Frontend URLs
   FRONTEND_URL=http://localhost:3000
   FRONTEND_PROD_URL=https://sports-ai27.web.app

   # AI Service (Future integration)
   AI_SERVICE_URL=http://localhost:8000
   AI_API_KEY=your_api_key
   ```

### Important Security Notes
- **Never commit `.env` file** - it's in `.gitignore`
- Use strong JWT_SECRET in production
- Use environment-specific secrets (different for dev/prod)

---

## Running Locally

### Start Development Server

```bash
npm run dev
```

Expected output:
```
🚀 Server is running on port 5000
Environment: development
MongoDB connected successfully
```

### Verify Server is Running

Open in browser or Postman:
```
GET http://localhost:3000/health
```

Response:
```json
{
  "success": true,
  "message": "Server is running"
}
```

### Available Scripts

```bash
npm run dev      # Development with auto-reload
npm run build    # Compile TypeScript to JavaScript
npm start        # Run production build
npm run lint     # Check code quality
```

---

## Docker Setup (Optional)

### Build and Run with Docker

```bash
# Build image
docker build -t sports-ai-backend .

# Run container
docker run -p 5000:5000 --env-file .env sports-ai-backend
```

### Using Docker Compose (with MongoDB)

```bash
# Start services
docker-compose up

# Stop services
docker-compose down
```

Services started:
- Backend: http://localhost:5000
- MongoDB: localhost:27017

---

## Google Cloud Deployment

### Prerequisites
- Google Cloud Account
- gcloud CLI installed
- Project created on Google Cloud Console

### Step 1: Set Up Google Cloud

```bash
# Install gcloud CLI (if not already installed)
# Download from: https://cloud.google.com/sdk/docs/install

# Authenticate
gcloud auth login

# Set project
gcloud config set project YOUR_PROJECT_ID
```

### Step 2: Deploy to Cloud Run

```bash
# Navigate to backend directory
cd backend

# Deploy
gcloud run deploy sports-ai-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars MONGODB_URI=your_atlas_uri,JWT_SECRET=your_secret
```

### Step 3: Configure Environment Variables

In Google Cloud Console:
1. Go to Cloud Run → sports-ai-backend → Edit & Deploy
2. Add environment variables:
   - MONGODB_URI (use MongoDB Atlas URI)
   - JWT_SECRET
   - FRONTEND_PROD_URL
   - Other production settings

### Step 4: Update Frontend

Update API URLs in frontend to point to Cloud Run URL:

In [frontend/.env](../frontend/.env):
```env
NEXT_PUBLIC_API_URL=https://sports-ai-backend-xxxxx.a.run.app
```

### Step 5: Enable CORS

The backend already has CORS configured for:
- http://localhost:3000 (development)
- https://sports-ai27.web.app (production)

### Monitoring Deployment

```bash
# View logs
gcloud run logs read sports-ai-backend --limit 50

# View service details
gcloud run services describe sports-ai-backend

# Update service
gcloud run deploy sports-ai-backend --source .
```

---

## API Documentation

### Authentication

**Register User**
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Athlete",
  "email": "john@example.com",
  "password": "securePassword123",
  "phone": "+91-9999999999",
  "sports": ["Cricket", "Badminton"],
  "location": "Mumbai"
}
```

**Login**
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

Response includes `token` - use in Authorization header:
```http
Authorization: Bearer your_token_here
```

### Videos

**Upload Video**
```http
POST /api/videos
Authorization: Bearer token
Content-Type: multipart/form-data

- file: video file
- title: "Cricket Batting Technique"
- description: "My batting practice"
- sport: "Cricket"
- level: "Beginner"
- tags: "batting,practice"
```

**Get Videos**
```http
GET /api/videos?sport=Cricket&level=Beginner&page=1&limit=10
```

**Like Video**
```http
POST /api/videos/:videoId/like
Authorization: Bearer token
```

### Community

**Create Post**
```http
POST /api/community
Authorization: Bearer token
Content-Type: application/json

{
  "content": "Just improved my technique!",
  "sport": "Cricket"
}
```

**Get Posts**
```http
GET /api/community?sport=Cricket&page=1&limit=10
```

### Rankings

**Get Leaderboard**
```http
GET /api/rankings/leaderboard?sport=Cricket&zone=National&limit=50
```

---

## Testing

### Using Postman

1. Import the API collection: `backend/postman_collection.json` (if available)
2. Set environment variables:
   - `base_url`: http://localhost:5000
   - `token`: (get from login response)
3. Run tests

### Manual Testing

```bash
# Test health endpoint
curl http://localhost:5000/health

# Test registration
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123"
  }'

# Test login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

---

## Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:** Ensure MongoDB is running:
```bash
mongod  # Start MongoDB
```

### Port Already in Use
```
Error: listen EADDRINUSE :::5000
```
**Solution:** Change PORT in .env or kill process using port 5000

### JWT Verification Failed
```
Error: Invalid token
```
**Solution:** Ensure JWT_SECRET is the same in .env and verify token hasn't expired

### File Upload Size Limit
```
Error: File too large
```
**Solution:** Increase MAX_FILE_SIZE in .env

---

## Next Steps

1. **Set up email notifications** - Configure SMTP for alerts
2. **Integrate AI video analysis** - Connect to ML service
3. **Set up Firebase Storage** - For video hosting
4. **Implement caching** - Redis for performance
5. **Set up monitoring** - Cloud Logging & Error Reporting
6. **Load testing** - Test with realistic traffic

---

## Support & Resources

- **Express.js Docs:** https://expressjs.com/
- **MongoDB Docs:** https://docs.mongodb.com/
- **Google Cloud Run:** https://cloud.google.com/run/docs
- **JWT Auth:** https://jwt.io/

---

**Last Updated:** April 2026
