import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Request } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists in the backend storage area so it matches the static route.
export const uploadsDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    const destination = file.fieldname === 'avatar' ? path.join(uploadsDir, 'avatars') : uploadsDir;
    if (!fs.existsSync(destination)) {
      fs.mkdirSync(destination, { recursive: true });
    }
    cb(null, destination);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const allowedVideoMimes = new Set(['video/mp4', 'video/quicktime', 'video/x-msvideo']);
const allowedVideoExts = new Set(['.mp4', '.mov', '.avi']);
const allowedImageMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const allowedImageExts = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isAvatar = file.fieldname === 'avatar';
  const valid = isAvatar
    ? allowedImageMimes.has(file.mimetype) && allowedImageExts.has(ext)
    : allowedVideoMimes.has(file.mimetype) && allowedVideoExts.has(ext);

  if (valid) {
    return cb(null, true);
  }

  const error = new Error(
    isAvatar
      ? 'Invalid image type. Use JPEG, PNG, or WebP.'
      : 'Invalid video type. Use MP4, MOV, or AVI.'
  ) as Error & { status?: number };
  error.status = 400;
  cb(error);
};

export const uploadMiddleware = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '104857600') }, // 100MB default
  fileFilter,
});
