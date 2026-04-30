# Frontend-Backend Integration Guide

This guide explains how to connect your Next.js frontend to the Sports AI backend.

## 📁 Project Structure

```
sports_ai/
├── frontend/               # Next.js frontend
│   ├── src/
│   │   ├── app/           # Next.js pages
│   │   └── components/    # React components
│   ├── package.json
│   └── .env.local
│
├── backend/                # Express backend
│   ├── src/
│   │   ├── config/        # Configuration
│   │   ├── controllers/   # Business logic
│   │   ├── middleware/    # Express middleware
│   │   ├── models/        # MongoDB schemas
│   │   ├── routes/        # API endpoints
│   │   └── server.ts      # Entry point
│   ├── package.json
│   └── .env
```

## 🔌 API Integration

### 1. Set Frontend API URL

Create `.env.local` in your frontend root:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Or in production:
```env
NEXT_PUBLIC_API_URL=https://your-backend-cloud-run-url.a.run.app
```

### 2. Create API Service File

Create `src/lib/api.ts` in your frontend:

```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const apiClient = {
  async request(endpoint: string, options: RequestInit = {}) {
    const token = localStorage.getItem('authToken');
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'API request failed');
    }

    return response.json();
  },

  // Auth endpoints
  auth: {
    register: (data: any) => 
      apiClient.request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    
    login: (data: any) =>
      apiClient.request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    
    logout: () => apiClient.request('/api/auth/logout', { method: 'POST' }),
  },

  // User endpoints
  users: {
    getProfile: () => apiClient.request('/api/users/profile'),
    
    updateProfile: (data: any) =>
      apiClient.request('/api/users/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    
    getById: (userId: string) => apiClient.request(`/api/users/${userId}`),
    
    follow: (userId: string) =>
      apiClient.request(`/api/users/${userId}/follow`, { method: 'POST' }),
    
    unfollow: (userId: string) =>
      apiClient.request(`/api/users/${userId}/unfollow`, { method: 'POST' }),
  },

  // Video endpoints
  videos: {
    getAll: (params: any = {}) => {
      const query = new URLSearchParams(params).toString();
      return apiClient.request(`/api/videos?${query}`);
    },
    
    getById: (videoId: string) => apiClient.request(`/api/videos/${videoId}`),
    
    upload: (formData: FormData) =>
      fetch(`${API_URL}/api/videos`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
        },
        body: formData,
      }).then(r => r.json()),
    
    like: (videoId: string) =>
      apiClient.request(`/api/videos/${videoId}/like`, { method: 'POST' }),
    
    unlike: (videoId: string) =>
      apiClient.request(`/api/videos/${videoId}/unlike`, { method: 'POST' }),
    
    delete: (videoId: string) =>
      apiClient.request(`/api/videos/${videoId}`, { method: 'DELETE' }),
    
    getUserVideos: (userId: string) =>
      apiClient.request(`/api/videos/user/${userId}`),
  },

  // Ranking endpoints
  rankings: {
    getAll: (params: any = {}) => {
      const query = new URLSearchParams(params).toString();
      return apiClient.request(`/api/rankings?${query}`);
    },
    
    getUserRanking: (userId: string) =>
      apiClient.request(`/api/rankings/user/${userId}`),
    
    getLeaderboard: (params: any = {}) => {
      const query = new URLSearchParams(params).toString();
      return apiClient.request(`/api/rankings/leaderboard?${query}`);
    },
  },

  // Community endpoints
  community: {
    getPosts: (params: any = {}) => {
      const query = new URLSearchParams(params).toString();
      return apiClient.request(`/api/community?${query}`);
    },
    
    createPost: (data: any) =>
      apiClient.request('/api/community', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    
    likePost: (postId: string) =>
      apiClient.request(`/api/community/${postId}/like`, { method: 'POST' }),
    
    unlikePost: (postId: string) =>
      apiClient.request(`/api/community/${postId}/unlike`, { method: 'POST' }),
    
    deletePost: (postId: string) =>
      apiClient.request(`/api/community/${postId}`, { method: 'DELETE' }),
    
    addComment: (postId: string, data: any) =>
      apiClient.request(`/api/community/${postId}/comment`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },
};
```

### 3. Update Login Page

Example implementation in your login component:

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.auth.login({ email, password });
      
      // Save token
      localStorage.setItem('authToken', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
      
      // Redirect to dashboard
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin}>
      {error && <div className="error">{error}</div>}
      
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        required
      />
      
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        required
      />
      
      <button type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
}
```

## 🚀 Running Frontend & Backend Together

### Terminal 1 - Start Backend
```bash
cd backend
npm run dev
```

### Terminal 2 - Start Frontend
```bash
cd .. && npm run dev
```

Frontend: http://localhost:3000
Backend: http://localhost:5000

## 🔐 Authentication Flow

1. **User Registers/Logs In**
   - Frontend sends credentials to `/api/auth/login`
   - Backend validates and returns JWT token
   - Frontend stores token in localStorage

2. **Authenticated Requests**
   - Frontend includes token in Authorization header
   - Backend verifies token with JWT middleware
   - Request proceeds if valid

3. **Token Refresh**
   - Implement token refresh logic if using short-lived tokens
   - Or adjust JWT_EXPIRE in backend .env

## 📝 Common Integration Tasks

### Upload Video
```typescript
const handleVideoUpload = async (file: File, title: string, sport: string) => {
  const formData = new FormData();
  formData.append('video', file);
  formData.append('title', title);
  formData.append('sport', sport);
  formData.append('description', 'My video');

  const result = await apiClient.videos.upload(formData);
  console.log('Video uploaded:', result);
};
```

### Fetch Rankings
```typescript
const fetchLeaderboard = async () => {
  const data = await apiClient.rankings.getLeaderboard({
    sport: 'Cricket',
    zone: 'National',
    limit: 50,
  });
  console.log('Leaderboard:', data.leaderboard);
};
```

### Post to Community
```typescript
const createPost = async () => {
  const post = await apiClient.community.createPost({
    content: 'Just improved my technique!',
    sport: 'Cricket',
  });
  console.log('Post created:', post);
};
```

## 🐛 Troubleshooting Integration

### CORS Error
```
Access to XMLHttpRequest blocked by CORS policy
```
**Solution:** Backend CORS is already configured for:
- http://localhost:3000 (dev)
- https://sports-ai27.web.app (prod)

### Token Invalid Error
```
Invalid token
```
**Solution:**
- Clear localStorage and re-login
- Check JWT_SECRET matches in backend .env

### API Not Responding
```
Failed to fetch
```
**Solution:**
- Ensure backend is running on port 5000
- Check NEXT_PUBLIC_API_URL is correct
- Check network tab in browser DevTools

## 📚 Additional Resources

- **Fetch API:** https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
- **Next.js:** https://nextjs.org/docs
- **Express API:** https://expressjs.com/
- **JWT Auth:** https://jwt.io/introduction

---

Next step: Deploy both frontend and backend to production!
