import { useState } from 'react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loginUser, loginAdmin, registerAthlete, registerCoach } from '../api/api';
import { Leaf, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';

export function LoginPage() {
  const { login } = useAuth();
  const navigate   = useNavigate();
  const [params]   = useSearchParams();
  const isAdmin    = params.get('admin') === '1';

  // const [form, setForm]       = useState({ email: '', password: '' });
  const location = useLocation();
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const successMsg = location.state?.message   || '';
  const prefill    = location.state?.prefillEmail || '';

  const [form, setForm] = useState({ email: prefill, password: '' });

  
  const from     = location.state?.from?.pathname ?? null;

  // const submit = async e => {
  //   e.preventDefault(); setError(''); setLoading(true);
  //   try {
  //     const fn  = isAdmin ? loginAdmin : loginUser;
  //     const res = await fn(form);
  //     const { token, ...user } = res.data.data;
  //     login(token, user);
  //     // Go back to where they came from, or sensible defaults
  //     if (from && from !== '/login' && from !== '/register') {
  //       navigate(from, { replace: true });
  //     } else {
  //       navigate(isAdmin ? '/dashboard' : '/workouts', { replace: true });
  //     }
  //   } catch (err) {
  //     setError(err.response?.data?.message || 'Login failed');
  //   } finally { setLoading(false); }
  // };
  const submit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const fn  = isAdmin ? loginAdmin : loginUser;
      const res = await fn(form);

      // login() now fetches the full user internally — just pass the token
      await login(res.data.data.token);

      // After login resolves, user (with role) is in context
      if (from && from !== '/login' && from !== '/register') {
        navigate(from, { replace: true });
      } else {
        navigate(isAdmin ? '/dashboard' : '/workouts', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={isAdmin ? 'Admin Portal' : 'Welcome back'}
      subtitle={isAdmin ? 'Sign in to manage the platform' : 'Sign in to your FitFlab account'}
    >
      <form onSubmit={submit} className="auth-form">
        {error && <div className="auth-error"><AlertCircle size={16} />{error}</div>}
        {successMsg && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'var(--green-50)', border: '1px solid var(--green-200)',
            color: 'var(--green-700)', padding: '10px 14px',
            borderRadius: 'var(--radius-sm)', fontSize: '.88rem', fontWeight: 500,
          }}>
            <CheckCircle size={16} /> {successMsg}
          </div>
        )}

        <div className="field">
          <label className="field__label">Email</label>
          <input className="field__input" type="email" placeholder="you@example.com" required
            value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
        </div>

        <div className="field">
          <label className="field__label">Password</label>
          <div className="field__pw">
            <input className="field__input" type={showPw ? 'text' : 'password'}
              placeholder="••••••••" required
              value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
            <button type="button" className="field__pw-toggle" onClick={() => setShowPw(!showPw)}>
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn--primary auth-submit" disabled={loading}>
          {loading ? <span className="spinner" /> : (isAdmin ? 'Sign in as Admin' : 'Sign in')}
        </button>

        {!isAdmin && (
          <p className="auth-switch">
            Don't have an account?{' '}
            <Link to="/register" state={{ from: location.state?.from }}>Create one</Link>
          </p>
        )}
        {!isAdmin && (
          <p className="auth-switch" style={{ marginTop: 4 }}>
            Admin? <Link to="/login?admin=1">Admin portal →</Link>
          </p>
        )}
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const navigate    = useNavigate();
  const [params]    = useSearchParams();
  const defaultRole = params.get('role') === 'coach' ? 'coach' : 'athlete';

  const [role, setRole]       = useState(defaultRole);
  const [form, setForm]       = useState({ email: '', password: '', name: '', gender: 'male', dob: '', weight: '', height: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');
  const location = useLocation();
  const from     = location.state?.from?.pathname ?? null;

  // const submit = async e => {
  //   e.preventDefault(); setError(''); setLoading(true);
  //   try {
  //     const fn   = role === 'coach' ? registerCoach : registerAthlete;
  //     const body = role === 'coach'
  //       ? { email: form.email, password: form.password, name: form.name, gender: form.gender }
  //       : { email: form.email, password: form.password, name: form.name, gender: form.gender,
  //           dob: form.dob, weight: +form.weight, height: +form.height };
  //     await fn(body);

  //     if (role === 'coach') {
  //       setSuccess('Application submitted! Wait for admin approval.');
  //     } else {
  //       // Athletes are immediately active — send them back where they came from
  //       if (from && from !== '/login' && from !== '/register') {
  //         navigate(from, { replace: true });
  //       } else {
  //         navigate('/workouts', { replace: true });
  //       }
  //     }
  //   } catch (err) {
  //     setError(err.response?.data?.message || 'Registration failed');
  //   } finally { setLoading(false); }
  // };

  // const submit = async e => {
  //   e.preventDefault();
  //   setError('');
  //   setLoading(true);
  //   try {
  //     const fn   = role === 'coach' ? registerCoach : registerAthlete;
  //     const body = role === 'coach'
  //       ? { email: form.email, password: form.password, name: form.name, gender: form.gender }
  //       : { email: form.email, password: form.password, name: form.name, gender: form.gender,
  //           dob: form.dob, weight: +form.weight, height: +form.height };

  //     const res = await fn(body);

  //     if (role === 'coach') {
  //       setSuccess('Application submitted! Wait for admin approval.');
  //     } else {
  //       // Auto-login the new athlete so they land with full role context
  //       await login(res.data.data.token);

  //       if (from && from !== '/login' && from !== '/register') {
  //         navigate(from, { replace: true });
  //       } else {
  //         navigate('/workouts', { replace: true });
  //       }
  //     }
  //   } catch (err) {
  //     setError(err.response?.data?.message || 'Registration failed');
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  // Replace the entire submit function inside RegisterPage:

  const submit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // ── Step 1: Register ──────────────────────────────────────────
      const fn   = role === 'coach' ? registerCoach : registerAthlete;
      const body = role === 'coach'
        ? { email: form.email, password: form.password, name: form.name, gender: form.gender }
        : { email: form.email, password: form.password, name: form.name, gender: form.gender,
            dob: form.dob, weight: +form.weight, height: +form.height };

      await fn(body);

      // Coaches just show pending message — no auto-login needed
      if (role === 'coach') {
        setSuccess('Application submitted! Wait for admin approval.');
        return;
      }

    } catch (err) {
      // Registration itself failed — show server message
      if (err.response?.status === 409) {
        setError('An account with this email already exists. Please log in instead.');
      } else {
        setError(
          err.response?.data?.message ||
          err.response?.data?.error   ||
          'Registration failed. Please check your details and try again.'
        );
      }
      setLoading(false);
      return; // stop here — don't attempt login
    }

    // ── Step 2: Auto-login (only reached if registration succeeded) ──
    try {
      const loginRes = await loginUser({
        email: form.email,
        password: form.password,
      });

      await login(loginRes.data.data.token);

      if (from && from !== '/login' && from !== '/register') {
        navigate(from, { replace: true });
      } else {
        navigate('/workouts', { replace: true });
      }

    } catch {
      // Registration worked but auto-login failed
      // Send them to login page with email pre-filled via state
      navigate('/login', {
        replace: true,
        state: {
          from: from || null,
          prefillEmail: form.email,
          message: 'Account created! Please log in to continue.',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  if (success) return (
    <AuthLayout title="Application Sent 🎉" subtitle="">
      <div style={{ textAlign: 'center', padding: '20px 0' }}>
        <div style={{ fontSize: '4rem', marginBottom: 16 }}>⏳</div>
        <p style={{ color: 'var(--mid)', marginBottom: 24 }}>{success}</p>
        <Link to="/login" className="btn btn--primary">Go to Login</Link>
      </div>
    </AuthLayout>
  );

  return (
    <AuthLayout title="Create your account" subtitle="Start your fitness journey today">
      <div className="role-tabs">
        {['athlete', 'coach'].map(r => (
          <button key={r} type="button"
            className={`role-tab${role === r ? ' active' : ''}`}
            onClick={() => setRole(r)}>
            {r === 'athlete' ? 'Athlete' : 'Coach'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="auth-form">
        {error && <div className="auth-error"><AlertCircle size={16} />{error}</div>}

        <div className="field">
          <label className="field__label">Full Name</label>
          <input className="field__input" placeholder="John Doe" required
            value={form.name} onChange={set('name')} />
        </div>
        <div className="field">
          <label className="field__label">Email</label>
          <input className="field__input" type="email" placeholder="you@example.com" required
            value={form.email} onChange={set('email')} />
        </div>
        <div className="field">
          <label className="field__label">Password</label>
          <input className="field__input" type="password" placeholder="••••••••" required
            value={form.password} onChange={set('password')} />
        </div>
        <div className="field">
          <label className="field__label">Gender</label>
          <select className="field__input" value={form.gender} onChange={set('gender')}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        {role === 'athlete' && (
          <>
            <div className="field">
              <label className="field__label">Date of Birth</label>
              <input className="field__input" type="date" required value={form.dob} onChange={set('dob')} />
            </div>
            <div className="fields-row">
              <div className="field">
                <label className="field__label">Weight (kg)</label>
                <input className="field__input" type="number" placeholder="70" required
                  value={form.weight} onChange={set('weight')} />
              </div>
              <div className="field">
                <label className="field__label">Height (cm)</label>
                <input className="field__input" type="number" placeholder="175" required
                  value={form.height} onChange={set('height')} />
              </div>
            </div>
          </>
        )}

        {role === 'coach' && (
          <div className="coach-notice">
            <AlertCircle size={14} />
            Coach accounts require admin approval before accessing coach features.
          </div>
        )}

        <button type="submit" className="btn btn--primary auth-submit" disabled={loading}>
          {loading ? <span className="spinner" /> : (role === 'coach' ? 'Apply as Coach' : 'Create Account')}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-blob auth-blob--1" />
        <div className="auth-blob auth-blob--2" />
      </div>
      <div className="auth-card">
        <Link to="/" className="auth-brand">
          <span className="auth-brand__icon"><Leaf size={18} /></span>
          <span>Fit<em>Flab</em></span>
        </Link>
        <h1 className="auth-title">{title}</h1>
        {subtitle && <p className="auth-subtitle">{subtitle}</p>}
        {children}
      </div>

      <style>{`
        .auth-page {
          min-height: 100vh; display: flex; align-items: center; justify-content: center;
          padding: 100px 20px 40px; position: relative;
        }
        .auth-bg { position: fixed; inset: 0; z-index: 0; pointer-events: none; }
        .auth-blob {
          position: absolute; border-radius: 50%; filter: blur(100px); opacity: .25;
        }
        .auth-blob--1 { width: 500px; height: 500px; background: #bbf7d0; top: -100px; right: -100px; }
        .auth-blob--2 { width: 400px; height: 400px; background: #dcfce7; bottom: -80px; left: -60px; }
        .auth-card {
          background: white; border-radius: var(--radius-xl); padding: 48px 40px;
          width: 100%; max-width: 440px; box-shadow: var(--shadow-lg);
          border: 1.5px solid var(--border); position: relative; z-index: 1;
          animation: fadeUp .5s ease;
        }
        .auth-brand {
          display: inline-flex; align-items: center; gap: 8px;
          font-family: var(--ff-display); font-size: 1.2rem; font-weight: 700;
          color: var(--charcoal); margin-bottom: 28px;
        }
        .auth-brand em { color: var(--green-600); font-style: normal; }
        .auth-brand__icon {
          width: 32px; height: 32px; border-radius: 8px;
          background: var(--green-600); color: white;
          display: flex; align-items: center; justify-content: center;
        }
        .auth-title {
          font-family: var(--ff-display); font-size: 1.8rem; font-weight: 800;
          color: var(--charcoal); margin-bottom: 6px;
        }
        .auth-subtitle { color: var(--muted); font-size: .92rem; margin-bottom: 28px; }
        .auth-form { display: flex; flex-direction: column; gap: 16px; margin-top: 24px; }
        .auth-error {
          display: flex; align-items: center; gap: 8px;
          background: #fef2f2; border: 1px solid #fecaca; color: #dc2626;
          padding: 10px 14px; border-radius: var(--radius-sm); font-size: .88rem;
        }
        .field { display: flex; flex-direction: column; gap: 6px; }
        .field__label { font-size: .84rem; font-weight: 600; color: var(--mid); }
        .field__input {
          padding: 11px 14px; border: 1.5px solid var(--border); border-radius: var(--radius-sm);
          font-size: .95rem; color: var(--charcoal); background: white;
          transition: border-color var(--transition), box-shadow var(--transition);
        }
        .field__input:focus {
          outline: none; border-color: var(--green-400);
          box-shadow: 0 0 0 3px rgba(74,222,128,.15);
        }
        .field__pw { position: relative; }
        .field__pw .field__input { width: 100%; padding-right: 44px; }
        .field__pw-toggle {
          position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
          background: none; color: var(--muted); display: flex; align-items: center;
        }
        .fields-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .auth-submit { width: 100%; justify-content: center; padding: 13px; font-size: .97rem; }
        .auth-switch { text-align: center; font-size: .87rem; color: var(--muted); }
        .auth-switch a { color: var(--green-700); font-weight: 600; }
        .auth-switch a:hover { text-decoration: underline; }
        .role-tabs { display: flex; gap: 8px; background: var(--stone); padding: 4px; border-radius: var(--radius-md); }
        .role-tab {
          flex: 1; padding: 10px; border-radius: calc(var(--radius-md) - 4px);
          background: transparent; color: var(--mid); font-weight: 500; font-size: .9rem;
          transition: all var(--transition);
        }
        .role-tab.active { background: white; color: var(--charcoal); box-shadow: var(--shadow-sm); }
        .coach-notice {
          display: flex; align-items: flex-start; gap: 8px;
          background: var(--green-50); border: 1px solid var(--green-200);
          color: var(--green-800); padding: 10px 14px; border-radius: var(--radius-sm);
          font-size: .85rem; line-height: 1.5;
        }
        .spinner {
          width: 18px; height: 18px; border: 2px solid rgba(255,255,255,.3);
          border-top-color: white; border-radius: 50%;
          animation: spin-slow .7s linear infinite; display: inline-block;
        }
      `}</style>
    </div>
  );
}
