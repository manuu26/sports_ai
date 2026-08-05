import { Request, Response, NextFunction } from 'express';

interface ErrorWithStatus extends Error {
  status?: number;
  code?: string;
}

export const errorHandler = (
  err: ErrorWithStatus,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const isFileTooLarge = err.name === 'MulterError' && err.code === 'LIMIT_FILE_SIZE';
  const status = isFileTooLarge ? 413 : err.status || 500;
  const message = isFileTooLarge
    ? 'Uploaded file is too large. Please use a smaller file.'
    : err.message || 'Internal Server Error';

  console.error(`[Error ${status}]: ${message}`);

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

type AsyncRouteHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<unknown> | unknown;

export const asyncHandler = (fn: AsyncRouteHandler) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
