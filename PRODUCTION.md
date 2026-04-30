# Production Readiness Guide

## 1. Environment Configuration

### Firebase Setup (Production)
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create or select your project
3. Enable Authentication → Google provider
4. Create web app → Get config:
```json
{
  "apiKey": "YOUR_API_KEY",
  "authDomain": "YOUR_PROJECT.firebaseapp.com",
  "projectId": "YOUR_PROJECT_ID",
  "storageBucket": "YOUR_PROJECT.appspot.com",
  "messagingSenderId": "YOUR_SENDER_ID",
  "appId": "YOUR_APP_ID"
}
```

### MongoDB Atlas Setup
1. Create [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account
2. Create free tier cluster (M0)
3. Configure network access: Add your deployment IP
4. Create database user
5. Get connection string:
```
mongodb+srv://<username>:<password>@cluster0.xxx.mongodb.net/<dbname>?retryWrites=true&w=majority
```

### Environment Variables

#### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=https://your-backend-url.onrender.com
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

#### Backend (.env)
```env
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://...
JWT_SECRET=generate_secure_random_string
FIREBASE_PROJECT_ID=your_firebase_project
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your_project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

## 2. HTTPS/SSL

### Using Vercel (Frontend)
- Vercel provides free SSL automatically
- Custom domain: Add in Vercel dashboard

### Using Render/Other Backend
- Use provided SSL certificate
- Or use Cloudflare for free SSL proxy

## 3. Error Handling

### Frontend Error Boundary
```tsx
'use client';
import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error:', error, errorInfo);
    // Send to error reporting service
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 text-center">
          <h1 className="text-2xl font-bold text-red-600">Something went wrong</h1>
          <p className="text-gray-600 mt-2">Please refresh the page</p>
        </div>
      );
    }
    return this.props.children;
  }
}
```

### Backend Error Logging
- Use Winston or similar for structured logging
- Consider services: Sentry, LogRocket

## 4. Rate Limiting

### Backend (express-rate-limit)
```bash
cd backend && npm install express-rate-limit
```

```ts
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests, please try again later'
});

app.use('/api/', limiter);
```

## Deployment Checklist

- [x] Set production Firebase config
- [x] Configure MongoDB Atlas connection
- [x] Set production environment variables
- [x] Enable HTTPS
- [x] Add error boundaries
- [x] Configure rate limiting
- [x] Test production build locally
- [ ] Deploy backend (Render)
- [ ] Deploy frontend (Vercel)
- [ ] Verify all features work
