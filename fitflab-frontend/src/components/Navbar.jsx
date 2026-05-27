import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Menu, X, Leaf } from 'lucide-react';

const navLinks = [
  { to: '/workouts',    label: 'Workouts' },
  { to: '/sessions',    label: 'Sessions' },
  { to: '/nutrition',   label: 'Nutrition' },
  { to: '/awareness',   label: 'Awareness' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate  = useNavigate();
  const [open, setOpen]       = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  useEffect(() => setOpen(false), [location]);

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <header className={`navbar${scrolled ? ' navbar--scrolled' : ''}`}>
      <div className="container navbar__inner">
        <Link to="/" className="navbar__logo">
          <span style={{marginTop: '10px'}}><img src="/favicon.svg" width={32} height={32} /></span>
          <span className="navbar__logo-text">Fit<em>Flab</em></span>
        </Link>

        
          <nav className={`navbar__links${open ? ' navbar__links--open' : ''}`}>
            {navLinks.map(l => (
              <Link key={l.to} to={l.to}
                className={`navbar__link${location.pathname.startsWith(l.to) ? ' active' : ''}`}>
                {l.label}
              </Link>
            ))}
            {user?.role === 'athlete' && (
              <Link to="/dashboard/athlete"
                className={`navbar__link${location.pathname === '/dashboard/athlete' ? ' active' : ''}`}>
                Dashboard
              </Link>
            )}
            {user && (user.role === 'admin' || user.role === 'coach') && (
              <Link to="/dashboard"
                className={`navbar__link${location.pathname === '/dashboard' ? ' active' : ''}`}>
                Dashboard
              </Link>
            )}
          </nav>

        <div className="navbar__actions">
          {user ? (
            <>
              <Link to="/profile" className="navbar__avatar" title={user.name}>
                {user.name?.charAt(0).toUpperCase()}
              </Link>
              <button className="btn btn--ghost btn--sm" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn--ghost btn--sm">Login</Link>
              <Link to="/register" className="btn btn--primary btn--sm">Get Started</Link>
            </>
          )}
          <button className="navbar__hamburger" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <style>{`
        .navbar {
          position: fixed; top: 0; left: 0; right: 0; z-index: 100;
          padding: 16px 0;
          transition: all var(--transition);
          background: rgba(250,249,246,.85);
          backdrop-filter: blur(0px);
        }
        .navbar--scrolled {
          padding: 10px 0;
          background: rgba(250,249,246,.95);
          backdrop-filter: blur(16px);
          box-shadow: 0 1px 0 var(--border);
        }
        .navbar__inner {
          display: flex; align-items: center; gap: 32px;
        }
        .navbar__logo {
          display: flex; align-items: center; gap: 8px;
          font-family: var(--ff-display); font-size: 1.4rem; font-weight: 700;
          color: var(--charcoal);
        }
        .navbar__logo em { color: var(--green-600); font-style: normal; }
        .navbar__logo-icon {
          width: 36px; height: 36px; border-radius: 10px;
          background: var(--green-600); color: white;
          display: flex; align-items: center; justify-content: center;
        }
        .navbar__links {
          display: flex; align-items: center; gap: 4px; flex: 1;
        }
        .navbar__link {
          padding: 6px 14px; border-radius: var(--radius-sm);
          font-size: .9rem; font-weight: 500; color: var(--mid);
          transition: all var(--transition);
        }
        .navbar__link:hover, .navbar__link.active {
          color: var(--green-700); background: var(--green-50);
        }
        .navbar__actions {
          display: flex; align-items: center; gap: 8px; margin-left: auto;
        }
        .navbar__avatar {
          width: 34px; height: 34px; border-radius: 50%;
          background: var(--green-600); color: white;
          display: flex; align-items: center; justify-content: center;
          font-weight: 600; font-size: .85rem;
        }
        .navbar__hamburger {
          display: none; background: none; color: var(--charcoal);
          padding: 4px;
        }

        /* Buttons */
        .btn {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          border-radius: var(--radius-sm); font-weight: 500;
          transition: all var(--transition); cursor: pointer; border: none;
        }
        .btn--primary {
          background: var(--green-600); color: white;
          padding: 10px 22px;
        }
        .btn--primary:hover { background: var(--green-700); transform: translateY(-1px); box-shadow: var(--shadow-md); }
        .btn--ghost {
          background: transparent; color: var(--mid);
          padding: 10px 16px; border: 1.5px solid var(--border);
        }
        .btn--ghost:hover { border-color: var(--green-300); color: var(--green-700); }
        .btn--sm { padding: 7px 16px; font-size: .88rem; }
        .btn--lg { padding: 14px 32px; font-size: 1rem; border-radius: var(--radius-md); }
        .btn--outline {
          background: transparent; border: 2px solid var(--green-600); color: var(--green-700);
          padding: 10px 22px;
        }
        .btn--outline:hover { background: var(--green-600); color: white; }

        @media (max-width: 768px) {
          .navbar__hamburger { display: flex; }
          .navbar__links {
            display: none; position: absolute; top: 100%; left: 0; right: 0;
            background: white; padding: 16px; flex-direction: column; align-items: flex-start;
            box-shadow: var(--shadow-lg); border-top: 1px solid var(--border);
          }
          .navbar__links--open { display: flex; }
        }
      `}</style>
    </header>
  );
}
