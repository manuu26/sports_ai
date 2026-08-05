# API Documentation

Base URL: `http://localhost:5000`

## Health

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | Public | API health check |

## Authentication

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register a user |
| POST | `/api/auth/login` | Public | Login with email and password |
| POST | `/api/auth/role` | Required | Assign role after authentication |
| POST | `/api/auth/promote-admin` | Required | Promote authenticated user to admin |
| POST | `/api/auth/logout` | Public | Logout endpoint |

## Users

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/users/profile` | Required | Current user profile |
| PUT | `/api/users/profile` | Required | Update current user profile |
| POST | `/api/users/avatar/upload` | Required | Upload user avatar |
| GET | `/api/users/feed/activity` | Required | Following activity feed |
| GET | `/api/users/:userId` | Required | Public user profile |
| GET | `/api/users/:userId/badges` | Required | User badges |
| GET | `/api/users/:userId/activity` | Required | User activity |
| POST | `/api/users/:userId/follow` | Required | Follow user |
| POST | `/api/users/:userId/unfollow` | Required | Unfollow user |

## Videos and Moderation

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/videos` | Required | Upload a video for analysis |
| GET | `/api/videos` | Optional | List videos |
| GET | `/api/videos/community` | Optional | Community video feed |
| GET | `/api/videos/user/:userId` | Optional | Videos by user |
| GET | `/api/videos/:videoId` | Optional | Video detail |
| POST | `/api/videos/:videoId/like` | Required | Like video |
| POST | `/api/videos/:videoId/unlike` | Required | Unlike video |
| POST | `/api/videos/:videoId/comments` | Required | Add comment |
| DELETE | `/api/videos/:videoId` | Required | Delete video |
| GET | `/api/videos/moderation/review` | Admin | Review moderation queue |
| PATCH | `/api/videos/moderation/:videoId` | Admin | Update moderation decision |

## Community

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/community` | Required | Create post |
| GET | `/api/community` | Optional | List posts |
| POST | `/api/community/:postId/like` | Required | Like post |
| POST | `/api/community/:postId/unlike` | Required | Unlike post |
| DELETE | `/api/community/:postId` | Required | Delete post |
| POST | `/api/community/:postId/comment` | Required | Add comment |

## Rankings

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/rankings` | Public | Rankings |
| GET | `/api/rankings/user/:userId` | Public | User ranking |
| GET | `/api/rankings/leaderboard` | Public | Leaderboard |

## Notifications

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/notifications` | Required | List notifications |
| GET | `/api/notifications/unread/count` | Required | Unread count |
| PUT | `/api/notifications/read-all` | Required | Mark all as read |
| PUT | `/api/notifications/:notificationId/read` | Required | Mark one as read |
| DELETE | `/api/notifications/:notificationId` | Required | Delete one notification |
| DELETE | `/api/notifications` | Required | Delete all notifications |

## Admin

All `/api/admin/*` routes require authenticated admin access.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/admin/dashboard` | Admin dashboard metrics |
| GET | `/api/admin/users` | Manage users |
| PUT | `/api/admin/users/:userId/disable` | Disable user |
| PUT | `/api/admin/users/:userId/enable` | Enable user |
| DELETE | `/api/admin/users/:userId` | Delete user |
| GET | `/api/admin/videos` | Manage videos |
| DELETE | `/api/admin/videos/:videoId` | Delete video |
| GET | `/api/admin/analytics` | Analytics |
| GET | `/api/admin/reports` | Reports |
| GET | `/api/admin/activity` | Activity logs |
| GET | `/api/admin/settings` | Admin settings |
| PUT | `/api/admin/settings` | Update admin settings |
