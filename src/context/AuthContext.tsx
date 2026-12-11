import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, testConnection, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, UserRole } from '../types';

interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  authReady: boolean;
  isLoading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  switchDemoPersona: (role: UserRole) => void;
  isAdmin: boolean;
  isAgent: boolean;
  isCustomer: boolean;
  isStaff: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_PERSONAS: Record<UserRole, UserProfile> = {
  admin: {
    id: 'usr_admin_eagle',
    email: 'eaglemind2026@gmail.com',
    name: 'Administrator (Eaglemind)',
    role: 'admin',
    department: 'Global Operations',
    createdAt: '2026-01-15T09:00:00.000Z'
  },
  agent: {
    id: 'agent_sarah_1',
    email: 'sarah.chen@flowdesk.io',
    name: 'Sarah Chen',
    role: 'agent',
    department: 'Tier 2 Technical Support',
    createdAt: '2026-02-10T11:30:00.000Z'
  },
  customer: {
    id: 'cust_enterprise_1',
    email: 'm.vance@acmecorp.com',
    name: 'Marcus Vance',
    role: 'customer',
    department: 'Acme Corp Infrastructure',
    createdAt: '2026-03-01T14:20:00.000Z'
  }
};

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => DEMO_PERSONAS.admin);
  const [authReady, setAuthReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    testConnection();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          const userDocRef = doc(db, 'users', fbUser.uid);
          const snap = await getDoc(userDocRef);
          const isBootstrapAdmin = fbUser.email === 'eaglemind2026@gmail.com' && fbUser.emailVerified;

          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setUserProfile({
              ...data,
              role: isBootstrapAdmin ? 'admin' : data.role
            });
          } else {
            const newProfile: UserProfile = {
              id: fbUser.uid,
              email: fbUser.email || 'user@flowdesk.io',
              name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Flowdesk User',
              role: isBootstrapAdmin ? 'admin' : 'customer',
              avatarUrl: fbUser.photoURL || undefined,
              createdAt: new Date().toISOString()
            };
            await setDoc(userDocRef, newProfile);
            setUserProfile(newProfile);
          }
        } catch (err) {
          console.warn('Firestore profile sync fallback:', err);
          setUserProfile({
            id: fbUser.uid,
            email: fbUser.email || 'user@flowdesk.io',
            name: fbUser.displayName || 'Flowdesk User',
            role: fbUser.email === 'eaglemind2026@gmail.com' && fbUser.emailVerified ? 'admin' : 'customer',
            createdAt: new Date().toISOString()
          });
        }
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err: unknown) {
      const message = getErrorMessage(err, 'Failed to sign in with Google');
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (err: unknown) {
      const message = getErrorMessage(err, 'Invalid email or password');
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const signUpWithEmail = async (email: string, pass: string, name: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      // Public self-registration always assigns customer role; staff roles are provisioned by admins
      const profile: UserProfile = {
        id: cred.user.uid,
        email,
        name,
        role: 'customer',
        createdAt: new Date().toISOString()
      };

      try {
        await setDoc(doc(db, 'users', cred.user.uid), profile);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${cred.user.uid}`);
      }
      setUserProfile(profile);
    } catch (err: unknown) {
      const message = getErrorMessage(err, 'Sign up failed');
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const sendPasswordReset = async (email: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to send password reset email'));
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await fbSignOut(auth);
      setUserProfile(DEMO_PERSONAS.customer);
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const switchDemoPersona = (role: UserRole) => {
    setUserProfile(DEMO_PERSONAS[role]);
    setError(null);
  };

  const role = userProfile?.role || 'customer';
  const isAdmin = role === 'admin';
  const isAgent = role === 'agent';
  const isCustomer = role === 'customer';
  const isStaff = isAdmin || isAgent;

  const value = useMemo(
    () => ({
      firebaseUser,
      userProfile,
      authReady,
      isLoading,
      error,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      logout,
      switchDemoPersona,
      isAdmin,
      isAgent,
      isCustomer,
      isStaff
    }),
    [firebaseUser, userProfile, authReady, isLoading, error, isAdmin, isAgent, isCustomer, isStaff]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
