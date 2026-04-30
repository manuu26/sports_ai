import jwt, { type Secret, type SignOptions } from 'jsonwebtoken';

export const generateToken = (
  userId: string,
  expiresIn: SignOptions['expiresIn'] = '7d'
): string => {
  const secret: Secret = process.env.JWT_SECRET || 'secret';
  return jwt.sign({ userId }, secret, {
    expiresIn,
  });
};

export const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'secret');
  } catch {
    return null;
  }
};
