export function PageLayout({ title, subtitle, action, children }) {
  return (
    <div className="page-layout">
      <div className="container">
        <div className="page-layout__header">
          <div>
            <h1 className="page-layout__title">{title}</h1>
            {subtitle && <p className="page-layout__subtitle">{subtitle}</p>}
          </div>
          {action && <div className="page-layout__action">{action}</div>}
        </div>
        {children}
      </div>
      <style>{`
        .page-layout { padding: 100px 0 60px; min-height: 100vh; }
        .page-layout__header {
          display: flex; justify-content: space-between; align-items: flex-start;
          margin-bottom: 40px; gap: 16px; flex-wrap: wrap;
        }
        .page-layout__title {
          font-family: var(--ff-display); font-size: 2.2rem; font-weight: 900;
          color: var(--charcoal);
        }
        .page-layout__subtitle { color: var(--muted); margin-top: 6px; }
      `}</style>
    </div>
  );
}

export function Card({ children, style, hover = true }) {
  return (
    <div className={`ui-card${hover ? ' ui-card--hover' : ''}`} style={style}>
      {children}
      <style>{`
        .ui-card {
          background: white; border-radius: var(--radius-lg); padding: 24px;
          border: 1.5px solid var(--border); transition: all var(--transition);
        }
        .ui-card--hover:hover { box-shadow: var(--shadow-lg); border-color: var(--green-200); transform: translateY(-2px); }
      `}</style>
    </div>
  );
}

export function LoadingSpinner({ size = 48 }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '80px 0' }}>
      <div style={{
        width: size, height: size,
        border: '3px solid var(--green-100)',
        borderTop: '3px solid var(--green-500)',
        borderRadius: '50%',
        animation: 'spin-slow .7s linear infinite'
      }} />
    </div>
  );
}

export function EmptyState({ icon, title, desc, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '80px 20px' }}>
      <div style={{ fontSize: '3.5rem', marginBottom: 16 }}>{icon}</div>
      <h3 style={{ fontFamily: 'var(--ff-display)', fontSize: '1.4rem', marginBottom: 8 }}>{title}</h3>
      <p style={{ color: 'var(--muted)', marginBottom: 24, maxWidth: 360, margin: '0 auto 24px' }}>{desc}</p>
      {action}
    </div>
  );
}

export function Badge({ children, color = 'green' }) {
  const colors = {
    green: { bg: 'var(--green-100)', text: 'var(--green-700)' },
    red:   { bg: '#fee2e2',          text: '#dc2626' },
    yellow:{ bg: '#fef9c3',          text: '#854d0e' },
    gray:  { bg: '#f3f4f6',          text: '#4b5563' },
  };
  const c = colors[color] || colors.green;
  return (
    <span style={{
      background: c.bg, color: c.text,
      padding: '3px 10px', borderRadius: 100,
      fontSize: '.75rem', fontWeight: 600,
    }}>
      {children}
    </span>
  );
}

export function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
      <style>{`
        .modal-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,.4);
          display: flex; align-items: center; justify-content: center;
          z-index: 200; padding: 20px; backdrop-filter: blur(4px);
          animation: fadeIn .15s ease;
        }
        .modal-box {
          background: white; border-radius: var(--radius-xl);
          width: 100%; max-width: 520px; box-shadow: var(--shadow-lg);
          animation: fadeUp .2s ease;
        }
        .modal-header {
          display: flex; justify-content: space-between; align-items: center;
          padding: 24px 28px; border-bottom: 1px solid var(--border);
        }
        .modal-title { font-family: var(--ff-display); font-size: 1.3rem; font-weight: 700; }
        .modal-close {
          background: var(--stone); border-radius: 50%; width: 32px; height: 32px;
          display: flex; align-items: center; justify-content: center;
          font-size: .9rem; color: var(--mid); transition: background var(--transition);
        }
        .modal-close:hover { background: var(--border); }
        .modal-body { padding: 28px; }
      `}</style>
    </div>
  );
}
