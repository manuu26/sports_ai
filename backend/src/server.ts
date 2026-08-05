import './config/env.js';
import express, { Request, Response } from 'express';
import cors, { type CorsOptions } from 'cors';
import rateLimit from 'express-rate-limit';
import { connectDB } from './config/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import { uploadsDir } from './middleware/upload.js';
import { sendPendingNotificationEmails } from './notificationService.js';
import { checkFaceForensicsHealth } from './utils/faceForensicsService.js';

// Routes
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import videoRoutes from './routes/videoRoutes.js';
import rankingRoutes from './routes/rankingRoutes.js';
import communityRoutes from './routes/communityRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// CORS Configuration
const frontendOrigins = [
  process.env.FRONTEND_URL,
  process.env.FRONTEND_PROD_URL,
  'http://localhost:3000',
  'http://localhost:3001',
  'https://sports-ai27.web.app',
].filter((origin): origin is string => Boolean(origin));

const corsOptions: CorsOptions = {
  origin: frontendOrigins,
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later' },
});
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // limit video uploads
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many uploads, please try again later' },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts, please try again later' },
});

// Apply rate limiting to API routes
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/', apiLimiter);
app.post(['/api/videos', '/api/videos/'], uploadLimiter);

// Serve uploaded files
app.use('/uploads', express.static(uploadsDir));

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ success: true, message: 'Server is running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/rankings', rankingRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

const startNotificationWorker = () => {
  const intervalMs = Number(process.env.NOTIFICATION_WORKER_INTERVAL_MS || 60_000);
  setInterval(() => {
    void sendPendingNotificationEmails();
  }, intervalMs);
};

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Error handling middleware
app.use(errorHandler);

// Connect to database and start server
const startServer = async () => {
  try {
    await connectDB();
    const faceForensicsUrl = process.env.FACEFORENSICS_SERVICE_URL || 'http://127.0.0.1:8001/analyze';
    console.log(`FaceForensics++ inference service configured at ${faceForensicsUrl}`);

    const healthStatus = await checkFaceForensicsHealth();
    if (healthStatus.ok) {
      console.log(healthStatus.message);
    } else {
      console.warn(healthStatus.message);
    }

    startNotificationWorker();
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
