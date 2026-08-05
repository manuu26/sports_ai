import { execFile } from 'child_process';
import { open } from 'fs/promises';
import path from 'path';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);
const allowedVideoMimes = new Set(['video/mp4', 'video/quicktime', 'video/x-msvideo']);
const allowedVideoExts = new Set(['.mp4', '.mov', '.avi']);

export interface VideoFileValidationResult {
  allowed: boolean;
  reason?: string;
  durationSeconds?: number;
}

const maxDurationSeconds = () => Number(process.env.MAX_VIDEO_DURATION_SECONDS || 120);
const maxFileSizeBytes = () => Number(process.env.MAX_FILE_SIZE || 104857600);
const requireDurationCheck = () => process.env.REQUIRE_VIDEO_DURATION_CHECK === 'true';

const hasValidVideoSignature = async (filePath: string, ext: string): Promise<boolean> => {
  const fileHandle = await open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(16);
    const { bytesRead } = await fileHandle.read(buffer, 0, buffer.length, 0);
    if (bytesRead < 12) return false;

    if (ext === '.avi') {
      return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 11) === 'AVI';
    }

    return buffer.toString('ascii', 4, 8) === 'ftyp';
  } finally {
    await fileHandle.close();
  }
};

const getDurationSeconds = async (filePath: string): Promise<number | null> => {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ]);
    const duration = Number(stdout.trim());
    return Number.isFinite(duration) ? duration : null;
  } catch {
    return null;
  }
};

export const validateUploadedVideoFile = async (
  file: Express.Multer.File
): Promise<VideoFileValidationResult> => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedVideoMimes.has(file.mimetype) || !allowedVideoExts.has(ext)) {
    return { allowed: false, reason: 'Invalid video type. Use MP4, MOV, or AVI.' };
  }

  const sizeLimit = maxFileSizeBytes();
  if (sizeLimit > 0 && file.size > sizeLimit) {
    return {
      allowed: false,
      reason: `Video is too large. Maximum size is ${Math.floor(sizeLimit / (1024 * 1024))}MB.`,
    };
  }

  const signatureOk = await hasValidVideoSignature(file.path, ext).catch(() => false);
  if (!signatureOk) {
    return {
      allowed: false,
      reason: 'Video file contents do not match the selected format.',
    };
  }

  const durationLimit = maxDurationSeconds();
  if (!durationLimit || durationLimit <= 0) {
    return { allowed: true };
  }

  const durationSeconds = await getDurationSeconds(file.path);
  if (durationSeconds === null) {
    return requireDurationCheck()
      ? {
          allowed: false,
          reason:
            'Video duration could not be verified. Please upload a valid MP4, MOV, or AVI file.',
        }
      : { allowed: true };
  }

  if (durationSeconds > durationLimit) {
    return {
      allowed: false,
      reason: `Video is too long. Maximum duration is ${durationLimit} seconds.`,
      durationSeconds,
    };
  }

  return { allowed: true, durationSeconds };
};
