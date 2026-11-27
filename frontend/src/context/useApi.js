import { useCallback } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';
export function useApi() {
  const { signOut } = useAuth();
  return useCallback((path, options = {}) => api(path, { ...options, onUnauthorized: signOut }), [signOut]);
}
