/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  User, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut 
} from 'firebase/auth';
import { auth } from '../firebase/firebase';
import { profileService } from '../services/profileService';

interface AuthContextType {
  currentUser: User | null;
  user: User | null;
  userRole: 'user' | 'admin' | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<any>;
  register: (email: string, pass: string) => Promise<any>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<'user' | 'admin' | null>(null);
  const [loading, setLoading] = useState(true);

  async function register(email: string, pass: string) {
    const res = await createUserWithEmailAndPassword(auth, email, pass);
    if (res.user) {
      await profileService.createUserProfile(res.user.uid, email);
    }
    return res;
  }

  function login(email: string, pass: string) {
    return signInWithEmailAndPassword(auth, email, pass);
  }

  function logout() {
    return signOut(auth);
  }

  useEffect(() => {
    // Safety timeout to prevent infinite blank/loading screen
    const timeoutId = setTimeout(() => {
      setLoading(false);
    }, 10000);

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      clearTimeout(timeoutId);
      setCurrentUser(user);
      
      if (user) {
        // Fetch role in background, don't block initial transition
        profileService.getUserProfile(user.uid)
          .then(profile => {
            setUserRole(profile?.role || 'user');
          })
          .catch(error => {
            console.error("Failed to fetch user role:", error);
            setUserRole('user');
          })
          .finally(() => {
            setLoading(false);
          });
      } else {
        setUserRole(null);
        setLoading(false);
      }
    }, (error) => {
      console.error("Auth state error:", error);
      setLoading(false);
    });

    return () => {
      unsubscribe();
      clearTimeout(timeoutId);
    };
  }, []);

  const value = {
    currentUser,
    user: currentUser, // Alias for easier use in components
    userRole,
    loading,
    login,
    register,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center p-8 text-center">
          <div className="relative">
            <div className="w-24 h-24 border-2 border-red-600/20 rounded-full animate-ping absolute inset-0"></div>
            <div className="w-24 h-24 border-t-2 border-red-600 rounded-full animate-spin relative z-10 transition-all duration-1000"></div>
          </div>
          <div className="mt-8 space-y-2 translate-y-4 animate-slide-up">
            <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white">Establishing <span className="text-red-600">Connection</span></h2>
            <p className="text-white/20 text-[10px] font-black uppercase tracking-[0.4em]">Archiving Global Data...</p>
          </div>
        </div>
      ) : children}
    </AuthContext.Provider>
  );
};
