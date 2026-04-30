# Deploy to Render & Vercel

## Prerequisites
- [Render account](https://render.com) 
- [Vercel account](https://vercel.com)
- [MongoDB Atlas account](https://www.mongodb.com/cloud/atlas) (free tier)

---

## Step 1: Set Up MongoDB Atlas

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create free account
2. Create cluster (M0 Free Tier) - select closest region
3. **Network Access**: Click "Network Access" → "Add IP Address" → Allow All (0.0.0.0/0)
4. **Database Access**: Click "Database Access" → "Add New User"
   - Username: sportsai
   - Password: Generate and save securely
5. **Cluster**: Click "Connect" → "Connect your application"
6. Copy connection string:
```
mongodb+srv://sportsai:<PASSWORD>@cluster0.xxx.mongodb.net/sports-ai?retryWrites=true&w=majority
```

---

## Step 2: Deploy Backend to Render

### Option A: Connect GitHub Repository

1. Push code to GitHub:
```bash
git init
git add .
git commit -m "Ready for deployment"
git remote add origin https://github.com/YOUR_USERNAME/sports-ai.git
git push -u origin main
```

2. Create Render account and connect GitHub
3. "New Web Service" → Select repository
4. Configure:
   - **Name**: sports-ai-backend
   - **Branch**: main
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Environment**: Node

5. Add Environment Variables:
```
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://sportsai:<PASSWORD>@cluster0.xxx.mongodb.net/sports-ai?retryWrites=true&w=majority
JWT_SECRET=generate-random-string-here
FRONTEND_URL=https://your-app.vercel.app
FRONTEND_PROD_URL=https://your-app.vercel.app
```

6. Click "Create Web Service"

### Option B: Render CLI

```bash
# Install Render CLI
npm install -g @render/cli

# Login
render login

# Create service
render web create \
  --name=sports-ai-backend \
  --repo=https://github.com/YOUR_USERNAME/sports-ai.git \
  --branch=main \
  --buildCommand="npm run build" \
  --startCommand="npm start" \
  --env=node \
  --plan=free
```

### Get Backend URL
After deployment, you'll get a URL like: `https://sports-ai-backend.onrender.com`

---

## Step 3: Deploy Frontend to Vercel

### Option A: Vercel Dashboard

1. Go to [Vercel](https://vercel.com) and sign up with GitHub
2. "Add New..." → Project
3. Import from GitHub
4. Configure:
   - **Framework Preset**: Next.js
   - **Root Directory**: ./
   
5. Add Environment Variables:
```
NEXT_PUBLIC_API_URL=https://sports-ai-backend.onrender.com
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyBqHz_lTk_eJ9KNgVtdNBuSaRE7Pk4uxEU
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=sportsai-6f9ea.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=sportsai-6f9ea
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=sportsai-6f9ea.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1014777124680
NEXT_PUBLIC_FIREBASE_APP_ID=1:1014777124680:web:92dbec612f10bf014fc57d
```

6. Click "Deploy"

### Option B: Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

### Get Frontend URL
After deployment: `https://sports-ai.vercel.app`

---

## Step 4: Update CORS on Backend

After getting Vercel URL, update Render environment variables:

In Render dashboard → Your backend → Environment:
```
FRONTEND_PROD_URL=https://sports-ai.vercel.app
```

Or update backend/src/server.ts CORS origins:
```ts
const frontendOrigins = [
  'https://sports-ai.vercel.app',
  // ... other origins
];
```

---

## Step 5: Verify Deployment

### Test Health Endpoint
```
GET https://sports-ai-backend.onrender.com/health
```

Expected:
```json
{
  "success": true,
  "message": "Server is running"
}
```

### Test Frontend
1. Visit `https://sports-ai.vercel.app`
2. Try login with Google
3. Upload a video
4. Check community

---

## Quick Commands

### Backend (Render)
```bash
# View logs
render logs -s sports-ai-backend

# Redeploy
render deploy -s sports-ai-backend
```

### Frontend (Vercel)
```bash
# View logs
vercel logs sports-ai

# Redeploy
vercel --prod --force
```

---

## Troubleshooting

### CORS Errors
- Update `FRONTEND_PROD_URL` in backend .env
- Add domain to CORS origins in server.ts

### MongoDB Connection
- Check network access allows all IPs
- Verify username/password in connection string

### Build Errors
- Ensure all dependencies are in package.json
- Check TypeScript compiles locally first

### 502 Bad Gateway
- Backend not running - check build logs
- Port not configured correctly

---

## Complete Environment Variables

### Backend (.env for Render)
```
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://sportsai:YOUR_PASSWORD@cluster0.xxx.mongodb.net/sports-ai?retryWrites=true&w=majority
JWT_SECRET=super-secret-jwt-key-min-32-chars-long
FRONTEND_URL=https://your-app.vercel.app
FRONTEND_PROD_URL=https://your-app.vercel.app
```

### Frontend (.env.local for Vercel)
```
NEXT_PUBLIC_API_URL=https://sports-ai-backend.onrender.com
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyBqHz_lTk_eJ9KNgVtdNBuSaRE7Pk4uxEU
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=sportsai-6f9ea.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=sportsai-6f9ea
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=sportsai-6f9ea.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1014777124680
NEXT_PUBLIC_FIREBASE_APP_ID=1:1014777124680:web:92dbec612f10bf014fc57d
```

---

## URLs After Deployment

| Service | URL |
|---------|-----|
| Frontend | https://sports-ai.vercel.app |
| Backend | https://sports-ai-backend.onrender.com |
| API | https://sports-ai-backend.onrender.com/api |

Update your app or Postman to use these URLs!
