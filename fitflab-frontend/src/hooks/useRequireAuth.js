import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * useRequireAuth()
 *
 * Returns a `guard(fn)` wrapper. If the user is logged in, `fn()` runs normally.
 * If not, they're redirected to /login with the current location saved in state,
 * so after login they return exactly here.
 *
 * Usage:
 *   const guard = useRequireAuth();
 *   <button onClick={guard(() => setShowLog(true))}>Log Workout</button>
 */
export function useRequireAuth() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const location   = useLocation();

  return function guard(fn) {
    return function (...args) {
      if (user) {
        return fn(...args);
      }
      navigate('/login', { state: { from: location } });
    };
  };

  
}