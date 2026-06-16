import { create } from 'zustand';

interface AuthState {
  token: string | null;
  admin: any;
  login: (token: string, admin: any) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
  isSuperAdmin: () => boolean;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: localStorage.getItem('token'),
  admin: localStorage.getItem('admin') ? JSON.parse(localStorage.getItem('admin')!) : null,
  
  login: (token: string, admin: any) => {
    localStorage.setItem('token', token);
    localStorage.setItem('admin', JSON.stringify(admin));
    set({ token, admin });
  },
  
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('admin');
    set({ token: null, admin: null });
  },
  
  isAuthenticated: () => !!get().token,
  isSuperAdmin: () => get().admin?.role === 'SUPERADMIN',
  isAdmin: () => get().admin?.role === 'ADMIN' || get().admin?.role === 'SUPERADMIN',
}));
