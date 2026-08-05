import type { IUser } from '../models/User.js';

const ADMIN_EMAILS = ['sports.ai.mys@gmail.com'];

export const isConfiguredAdminEmail = (email?: string | null): boolean => {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase());
};

export const ensureAdminRoleForEmail = async (
  user: Pick<IUser, 'email' | 'role'> & { save: () => Promise<unknown> }
): Promise<boolean> => {
  if (!isConfiguredAdminEmail(user.email)) {
    return false;
  }

  if (user.role !== 'admin') {
    user.role = 'admin';
    await user.save();
  }

  return true;
};
