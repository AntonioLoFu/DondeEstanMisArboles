import { create } from 'zustand';
import { Session } from '@supabase/supabase-js';

type Role = 'citizen' | 'moderator' | 'admin';

interface AuthState {
  session: Session | null | undefined; // undefined = initializing
  role: Role | null;
  isGuest: boolean;
  setSession: (session: Session | null) => void;
  setRole: (role: Role | null) => void;
  setGuest: (value: boolean) => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: undefined,
  role: null,
  isGuest: false,
  setSession: (session) => set({ session }),
  setRole: (role) => set({ role }),
  setGuest: (value) => set({ isGuest: value }),
  signOut: () => set({ session: null, role: null, isGuest: false }),
}));
