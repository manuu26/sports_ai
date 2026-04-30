# ⚡ Quick Start Guide - Sports AI Full Stack

Get your Sports AI project running in minutes!

## 📋 Prerequisites

- Node.js 16+
- MongoDB (local or Atlas account)
- Git
- Postman (optional)

---

## 🚀 Backend Setup (5 minutes)

### 1. Install & Configure

```bash
cd backend
npm install
cp .env.example .env
```

### 2. Update .env

```env
MONGODB_URI=mongodb://localhost:27017/sports-ai
JWT_SECRET=your-secret-key-here-change-later
PORT=5000
NODE_ENV=development
```

### 3. Start Backend

```bash
npm run dev
```

✅ Expected output:
```
🚀 Server is running on port 5000
Environment: development
MongoDB connected successfully
```

---

## 🎨 Frontend Setup (3 minutes)

### 1. Install & Configure

```bash
cd ..
npm install
touch .env.local
```

### 2. Update .env.local

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### 3. Start Frontend

```bash
npm run dev
```

✅ Expected output:
```
▲ Next.js 16.2.4
- Ready in 2.5s
- Local: http://localhost:3000
```

---

## ✨ Test the Stack

### Open in Browser
- **Frontend:** http://localhost:3000
- **Backend:** http://localhost:5000/health
- **API Docs:** See [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)

### Test Endpoints with Curl

**1. Check Backend Health**
```bash
curl http://localhost:5000/health
```

**2. Register User**
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Athlete",
    "email": "athlete@test.com",
    "password": "password123",
    "sports": ["Cricket"]
  }'
```

**3. Login**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "athlete@test.com",
    "password": "password123"
  }'
```

Save the returned `token` for next requests!

**4. Get Profile (replace TOKEN)**
```bash
curl http://localhost:5000/api/users/profile \
  -H "Authorization: Bearer TOKEN"
```

---

## 🏗️ Project Structure

```
sports_ai/
├── backend/                    # Express + MongoDB
│   ├── src/
│   │   ├── config/            # DB, Email config
│   │   ├── controllers/       # API logic
│   │   ├── middleware/        # Auth, errors
│   │   ├── models/            # User, Video, etc
│   │   ├── routes/            # API routes
│   │   └── server.ts          # Entry point
│   ├── package.json
│   ├── .env.example
│   └── README.md
│
├── src/                        # Next.js Frontend
│   ├── app/
│   │   ├── page.tsx           # Home page
│   │   ├── login/
│   │   ├── dashboard/
│   │   ├── community/
│   │   └── ...other pages
│   └── components/
│
├── INTEGRATION_GUIDE.md         # Frontend ↔️ Backend
├── DEPLOYMENT_GUIDE.md          # Deployment steps
└── README.md
```

---

## 🎯 Next Steps

### Development
- [ ] Implement user registration UI
- [ ] Add video upload functionality
- [ ] Create dashboard page
- [ ] Build community features
- [ ] Implement rankings display

### Deployment
- [ ] Set up MongoDB Atlas
- [ ] Deploy backend to Google Cloud Run
- [ ] Deploy frontend to Firebase Hosting
- [ ] Configure CI/CD

### Production Checklist
- [ ] Change JWT_SECRET
- [ ] Set secure CORS origins
- [ ] Enable HTTPS
- [ ] Set up monitoring/logging
- [ ] Configure email service
- [ ] Set up error tracking

---

## 🔧 Common Commands

### Backend
```bash
npm run dev       # Development with hot reload
npm run build     # Compile TypeScript
npm start         # Run production build
npm run lint      # Check code quality
```

### Frontend
```bash
npm run dev       # Development server
npm run build     # Production build
npm run lint      # ESLint check
```

### Docker (Optional)
```bash
docker-compose up           # Start all services
docker-compose down         # Stop services
docker build -t app .       # Build image
docker run -p 5000:5000 app # Run container
```

---

## 🚀 Deploy to Cloud

### Backend → Google Cloud Run
```bash
cd backend
gcloud run deploy sports-ai-backend --source . --region us-central1
```

### Frontend → Firebase Hosting
```bash
npm run build
firebase deploy --only hosting
```

See [DEPLOYMENT_GUIDE.md](./backend/DEPLOYMENT_GUIDE.md) for detailed steps.

---

## 📊 API Overview

### Auth
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout

### Users
- `GET /api/users/profile` - Get your profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/:userId` - Get user profile
- `POST /api/users/:userId/follow` - Follow user

### Videos
- `POST /api/videos` - Upload video
- `GET /api/videos` - Get videos
- `GET /api/videos/:videoId` - Get video details
- `POST /api/videos/:videoId/like` - Like video

### Community
- `POST /api/community` - Create post
- `GET /api/community` - Get posts
- `POST /api/community/:postId/comment` - Comment

### Rankings
- `GET /api/rankings` - Get rankings
- `GET /api/rankings/leaderboard` - Get leaderboard

---

## 🆘 Troubleshooting

| Problem | Solution |
|---------|----------|
| MongoDB connection error | Ensure MongoDB is running: `mongod` |
| Port 5000 in use | Change PORT in .env or kill process |
| Can't reach backend | Check NEXT_PUBLIC_API_URL in .env.local |
| CORS error | Verify CORS config in backend |
| Token invalid | Clear localStorage and re-login |

---

## 📚 Resources

- **Backend Tutorial:** [DEPLOYMENT_GUIDE.md](./backend/DEPLOYMENT_GUIDE.md)
- **Frontend Integration:** [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)
- **API Documentation:** [Backend README](./backend/README.md)
- **Express Docs:** https://expressjs.com/
- **Next.js Docs:** https://nextjs.org/docs
- **MongoDB Docs:** https://docs.mongodb.com/

---

## ✅ Success Checklist

- [ ] Backend running on http://localhost:5000
- [ ] Frontend running on http://localhost:3000
- [ ] Can register user
- [ ] Can login with JWT token
- [ ] Can upload video
- [ ] Can view leaderboards
- [ ] Community posts working

---

**You're all set! Start building amazing features! 🎉**

Questions? Check the guides above or review the source code comments.
