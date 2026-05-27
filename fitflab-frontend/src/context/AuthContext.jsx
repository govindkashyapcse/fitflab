import { createContext, useContext, useState, useEffect } from 'react';
import { getMe } from '../api/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  // On app mount — restore session from token
  useEffect(() => {
    const token = localStorage.getItem('ff_token');
    if (!token) { setLoading(false); return; }
    getMe()
      .then(r => setUser(r.data.data))
      .catch(() => localStorage.removeItem('ff_token'))
      .finally(() => setLoading(false));
  }, []);

  /**
   * Call this after a successful /login or /admin/login response.
   * Stores the token then fetches the full user (including role)
   * via GET /auth/me so role-based rendering works immediately.
   */
  const login = async (token) => {
    localStorage.setItem('ff_token', token);
    try {
      const r = await getMe();
      setUser(r.data.data);
    } catch {
      // getMe failed — token might be malformed; clear it
      localStorage.removeItem('ff_token');
      setUser(null);
    }
  };

  const logout = () => {
    localStorage.removeItem('ff_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);