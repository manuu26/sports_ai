import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { devtools } from 'zustand/middleware';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, getFirebaseConfigError } from '@/lib/firebase';

interface User {
  id: string;
  name: string;
  email: string;
  role?: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

interface AuthActions {
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (name: string, email: string, password: string, role: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  setUserFromFirebase: (firebaseUser: FirebaseUser | null) => Promise<void>;
  clearError: () => void;
}

const getErrorMessage = (error: unknown, fallback: string) => {
  return error instanceof Error ? error.message : fallback;
};

const getFirebaseAuth = () => {
  if (!auth) {
    throw new Error(getFirebaseConfigError() || 'Firebase is not configured');
  }

  return auth;
};

const mapFirebaseUser = async (firebaseUser: FirebaseUser, role?: string): Promise<User> => {
  const tokenResult = await firebaseUser.getIdTokenResult();
  const tokenRole = typeof tokenResult.claims.role === 'string' ? tokenResult.claims.role : undefined;

  return {
    id: firebaseUser.uid,
    name: firebaseUser.displayName || firebaseUser.email || 'User',
    email: firebaseUser.email || '',
    role: role || tokenRole || 'athlete',
  };
};

export const useAuthStore = create<AuthState & AuthActions>()(
  devtools(
    persist(
      (set, get) => ({
        token: null,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,

        login: async (email, password) => {
          set({ isLoading: true, error: null });
          try {
            const credential = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
            const token = await credential.user.getIdToken();

            set({
              token,
              user: await mapFirebaseUser(credential.user),
              isAuthenticated: true,
              isLoading: false,
            });
          } catch (err: unknown) {
            set({ error: getErrorMessage(err, 'Login failed'), isLoading: false });
          }
        },

        loginWithGoogle: async () => {
          set({ isLoading: true, error: null });
          try {
            const provider = new GoogleAuthProvider();
            provider.addScope('profile');
            provider.addScope('email');

            const credential = await signInWithPopup(getFirebaseAuth(), provider);
            const token = await credential.user.getIdToken();

            set({
              token,
              user: await mapFirebaseUser(credential.user, get().user?.role),
              isAuthenticated: true,
              isLoading: false,
            });
          } catch (err: unknown) {
            set({ error: getErrorMessage(err, 'Google sign-in failed'), isLoading: false });
          }
        },

        register: async (name, email, password, role) => {
          set({ isLoading: true, error: null });
          try {
            const credential = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password);
            await updateProfile(credential.user, { displayName: name });
            const token = await credential.user.getIdToken();

            set({
              token,
              user: {
                id: credential.user.uid,
                name,
                email,
                role,
              },
              isAuthenticated: true,
              isLoading: false,
            });
          } catch (err: unknown) {
            set({ error: getErrorMessage(err, 'Registration failed'), isLoading: false });
          }
        },

        logout: async () => {
          if (auth) {
            await signOut(auth);
          }
          set({ token: null, user: null, isAuthenticated: false, error: null });
        },

        checkAuth: async () => {
          set({ isLoading: true });
          try {
            const firebaseAuth = getFirebaseAuth();
            const currentUser = firebaseAuth.currentUser;

            if (currentUser) {
              const token = await currentUser.getIdToken();
              const user = await mapFirebaseUser(currentUser, get().user?.role);
              set({ token, user, isAuthenticated: true, error: null });
            } else {
              set({ token: null, user: null, isAuthenticated: false, error: null });
            }
          } catch (err: unknown) {
            set({
              token: null,
              user: null,
              isAuthenticated: false,
              error: getErrorMessage(err, 'Authentication check failed'),
            });
          } finally {
            set({ isLoading: false });
          }
        },

setUserFromFirebase: async (firebaseUser) => {
          if (!firebaseUser) {
            // Clear cookie on logout
            if (typeof document !== 'undefined') {
              document.cookie = 'firebaseIdToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
            }
            set({ token: null, user: null, isAuthenticated: false, isLoading: false });
            return;
          }

          const token = await firebaseUser.getIdToken();

          // Set cookie for middleware access
          if (typeof document !== 'undefined') {
            document.cookie = `firebaseIdToken=${token}; path=/; max-age=3600; SameSite=Lax`;
          }

          set({
            token,
            user: await mapFirebaseUser(firebaseUser, get().user?.role),
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        },

        clearError: () => set({ error: null }),
      }),
      {
        name: 'auth-storage',
        storage: createJSONStorage(() => localStorage),
      }
    ),
    { name: 'AuthStore' }
  )
);

if (typeof window !== 'undefined' && auth) {
  onAuthStateChanged(auth, (firebaseUser) => {
    void useAuthStore.getState().setUserFromFirebase(firebaseUser);
  });
}

