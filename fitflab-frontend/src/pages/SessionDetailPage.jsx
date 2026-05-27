import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Dumbbell, Flame, Repeat, ChevronRight,
  Trash2, Play, Zap, BarChart2, Clock, AlertCircle,
  Plus, Search, X
} from 'lucide-react';
import { getSession, deleteSession, updateSession, getWorkouts } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/UI';
import { mediaUrl } from '../utils/mediaUrl';

/* ── constants ── */
const INTENSITY_META = {
  low:    { label: 'Low',    bg: '#dcfce7', text: '#166534', bar: '#22c55e', emoji: '🧘' },
  medium: { label: 'Medium', bg: '#fef9c3', text: '#854d0e', bar: '#eab308', emoji: '🏃' },
  high:   { label: 'High',   bg: '#fee2e2', text: '#991b1b', bar: '#ef4444', emoji: '🔥' },
};

const DEFAULT_INTENSITY = { label: 'Unknown', bg: '#f3f4f6', text: '#4b5563', bar: '#9ca3af', emoji: '💪' };

export default function SessionDetailPage() {
  const { id }      = useParams();
  const navigate    = useNavigate();
  const { user }    = useAuth();
  const isCoach     = user?.role === 'coach' || user?.role === 'admin';

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [deleting, setDeleting] = useState(false);

  const [showAddWorkout, setShowAddWorkout] = useState(false);
  const [allWorkouts, setAllWorkouts]       = useState([]);
  const [loadingAll, setLoadingAll]         = useState(false);
  const [searchQ, setSearchQ]               = useState('');
  const [mutating, setMutating]             = useState(false); // true while any PATCH is in flight

  useEffect(() => {
    getSession(id)
      .then(r => setSession(r.data.data))
      .catch(() => setError('Failed to load session.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    if (!confirm('Permanently delete this session?')) return;
    setDeleting(true);
    try {
      await deleteSession(id);
      navigate('/sessions');
    } catch {
      setDeleting(false);
      alert('Failed to delete session.');
    }
  };

  /* ── fetch all workouts (only when the modal opens) ── */
  const openAddModal = async () => {
    setShowAddWorkout(true);
    setSearchQ('');
    if (allWorkouts.length > 0) return; // already loaded
    setLoadingAll(true);
    try {
      const res = await getWorkouts();
      setAllWorkouts(res.data.data || []);
    } catch {
      /* silent — list stays empty, user sees no results */
    } finally {
      setLoadingAll(false);
    }
  };

  /* ── add a workout to the session ── */
  const handleAddWorkout = async (workout) => {
    if (mutating) return;
    const already = workouts.find(w => w._id === workout._id);
    if (already) return; // already in session
    setMutating(true);
    try {
      const newIds = [...workouts.map(w => w._id), workout._id];
      const res    = await updateSession(session._id, { workouts: newIds });
      // Optimistically update local state with full object so UI shows name/thumb instantly
      setSession(prev => ({
        ...prev,
        workouts: [...prev.workouts, workout],
      }));
    } catch {
      alert('Failed to add workout. Please try again.');
    } finally {
      setMutating(false);
    }
  };

  /* ── remove a workout from the session ── */
  const handleRemoveWorkout = async (workoutId) => {
    if (mutating) return;
    if (!confirm('Remove this workout from the session?')) return;
    setMutating(true);
    try {
      const newIds = workouts.filter(w => w._id !== workoutId).map(w => w._id);
      await updateSession(session._id, { workouts: newIds });
      setSession(prev => ({
        ...prev,
        workouts: prev.workouts.filter(w => w._id !== workoutId),
      }));
    } catch {
      alert('Failed to remove workout. Please try again.');
    } finally {
      setMutating(false);
    }
  };

  /* ── derived stats ── */
  const workouts   = session?.workouts || [];
  const totalKcal  = workouts.reduce((a, w) => a + (w.caloriesBurn || 0), 0);
  const totalSets  = workouts.reduce((a, w) => a + (w.sets || 0), 0);
  const totalReps  = workouts.reduce((a, w) => a + (w.sets || 0) * (w.reps || 0), 0);
  const estMinutes = Math.round(totalSets * 1.5 + workouts.length * 1); // rough estimate
  const intensity  = INTENSITY_META[session?.intensity] || DEFAULT_INTENSITY;

  /* ── loading / error states ── */
  if (loading) return <div style={{ paddingTop: 80 }}><LoadingSpinner /></div>;

  if (error || !session) return (
    <div style={{ paddingTop: 120, textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: 16 }}>⚠️</div>
      <p style={{ color: 'var(--muted)', marginBottom: 20 }}>{error || 'Session not found'}</p>
      <Link to="/sessions" className="btn btn--primary"
        style={{ display: 'inline-flex', gap: 6 }}>
        <ArrowLeft size={16} /> Back to Sessions
      </Link>
    </div>
  );

  return (
    <div className="sd-page">

      {/* ── Sticky breadcrumb ──
      <div className="sd-breadcrumb">
        <div className="container">
          <Link to="/sessions" className="sd-back">
            <ArrowLeft size={16} /> All Sessions
          </Link>
          <span className="sd-breadcrumb__sep">/</span>
          <span className="sd-breadcrumb__cur">{session.name}</span>
        </div>
      </div> */}

      {/* ── Hero banner ── */}
      <div className="container hero-wrap">
        <div className="sd-hero" >
          <div className="container sd-hero__inner" >
            <div className="sd-hero__left">
              <div className="sd-hero__intensity-pill" style={{ background: intensity.bg, color: intensity.text }}>
                <span>{intensity.emoji}</span>
                {intensity.label} Intensity
              </div>
              <h1 className="sd-hero__title">{session.name}</h1>
              {session.createdBy?.name && (
                <p className="sd-hero__by">
                  Designed by <strong>{session.createdBy.name}</strong>
                </p>
              )}
            </div>

            {isCoach && (
              <button
                className="btn btn--ghost btn--sm sd-delete-btn"
                onClick={handleDelete}
                disabled={deleting}
              >
                <Trash2 size={14} />
                {deleting ? 'Deleting…' : 'Delete Session'}
              </button>
            )}
          </div>
        </div>
        <div className='sd-img'>
          {session.thumbnail && (
            <img src={mediaUrl(session.thumbnail)} alt="" className="sd-hero__bg-img" />
          )}
        </div>
      </div>
      {/* ── Stats strip ── */}
      <div className="sd-stats-strip">
        <div className="container">
          <div className="sd-stats-row">
            {[
              { icon: <Dumbbell size={18} />, val: workouts.length,   unit: 'Exercises',   color: '#166534', bg: '#dcfce7' },
              { icon: <Flame     size={18} />, val: totalKcal,         unit: 'kcal Total',  color: '#dc2626', bg: '#fee2e2' },
              { icon: <Repeat    size={18} />, val: totalSets,         unit: 'Total Sets',  color: '#1d4ed8', bg: '#dbeafe' },
              { icon: <BarChart2 size={18} />, val: totalReps,         unit: 'Total Reps',  color: '#7c3aed', bg: '#ede9fe' },
              { icon: <Clock     size={18} />, val: `~${estMinutes}`,  unit: 'Min Est.',    color: '#854d0e', bg: '#fef9c3' },
            ].map(({ icon, val, unit, color, bg }, i) => (
              <div key={i} className="sd-stat">
                <div className="sd-stat__icon" style={{ background: bg, color }}>{icon}</div>
                <div className="sd-stat__val">{val}</div>
                <div className="sd-stat__unit">{unit}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Intensity progress bar ── */}
      <div className="container">
        <div className="sd-intensity-bar-wrap">
          <span className="sd-intensity-bar-label">Intensity level</span>
          <div className="sd-intensity-bar-track">
            <div
              className="sd-intensity-bar-fill"
              style={{
                width: session.intensity === 'low' ? '33%' : session.intensity === 'medium' ? '66%' : '100%',
                background: intensity.bar,
              }}
            />
          </div>
          <span className="sd-intensity-bar-label" style={{ color: intensity.text, fontWeight: 600 }}>
            {intensity.emoji} {intensity.label}
          </span>
        </div>
      </div>

      {/* ── Workout list ── */}
      <div className="container sd-workouts-section">
        <div className="sd-workouts-header">
          <h2 className="sd-workouts-title">
            <Zap size={20} style={{ color: 'var(--green-600)' }} />
            Exercises in this session
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="sd-workouts-count">
              {workouts.length} workout{workouts.length !== 1 ? 's' : ''}
            </span>
            {isCoach && (
              <button
                className="btn btn--primary btn--sm"
                onClick={openAddModal}
                disabled={mutating}
              >
                <Plus size={14} /> Add Workout
              </button>
            )}
          </div>
        </div>

        {showAddWorkout && (
            <div className="sd-modal-overlay" onClick={() => setShowAddWorkout(false)}>
              <div className="sd-modal" onClick={e => e.stopPropagation()}>

                {/* Modal header */}
                <div className="sd-modal-head">
                  <div>
                    <h2 className="sd-modal-title">Add Workout to Session</h2>
                    <p className="sd-modal-sub">
                      {workouts.length} already in session · select to add more
                    </p>
                  </div>
                  <button className="sd-modal-close" onClick={() => setShowAddWorkout(false)}>✕</button>
                </div>

                {/* Search bar */}
                <div className="sd-modal-search">
                  <Search size={16} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                  <input
                    placeholder="Search workouts…"
                    value={searchQ}
                    onChange={e => setSearchQ(e.target.value)}
                    autoFocus
                  />
                  {searchQ && (
                    <button
                      onClick={() => setSearchQ('')}
                      style={{ background: 'none', color: 'var(--muted)', display: 'flex', alignItems: 'center' }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Workout list */}
                <div className="sd-modal-list">
                  {loadingAll ? (
                    <div style={{ padding: '40px 0', display: 'flex', justifyContent: 'center' }}>
                      <div style={{
                        width: 32, height: 32, border: '3px solid var(--green-100)',
                        borderTop: '3px solid var(--green-500)', borderRadius: '50%',
                        animation: 'spin-slow .7s linear infinite',
                      }} />
                    </div>
                  ) : (() => {
                    const filtered = allWorkouts.filter(w =>
                      w.name.toLowerCase().includes(searchQ.toLowerCase())
                    );
                    if (filtered.length === 0) return (
                      <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--muted)', fontSize: '.9rem' }}>
                        No workouts found
                      </div>
                    );
                    return filtered.map(w => {
                      const inSession = !!workouts.find(s => s._id === w._id);
                      return (
                        <div key={w._id} className={`sd-modal-row${inSession ? ' sd-modal-row--added' : ''}`}>

                          {/* Thumb */}
                          <div className="sd-modal-row__thumb">
                            {w.thumbnail
                              ? <img src={mediaUrl(w.thumbnail)} alt={w.name} />
                              : <Dumbbell size={16} />
                            }
                          </div>

                          {/* Info */}
                          <div className="sd-modal-row__info">
                            <div className="sd-modal-row__name">{w.name}</div>
                            <div className="sd-modal-row__meta">
                              <span><Repeat size={11} /> {w.sets}×{w.reps} reps</span>
                              <span><Flame size={11} /> {w.caloriesBurn} kcal</span>
                            </div>
                          </div>

                          {/* Action */}
                          {inSession ? (
                            <span className="sd-modal-row__added-badge">✓ Added</span>
                          ) : (
                            <button
                              className="btn btn--primary btn--sm"
                              disabled={mutating}
                              onClick={() => handleAddWorkout(w)}
                            >
                              <Plus size={13} /> Add
                            </button>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>

                {/* Modal footer */}
                <div className="sd-modal-footer">
                  <span style={{ fontSize: '.84rem', color: 'var(--muted)' }}>
                    {workouts.length} workout{workouts.length !== 1 ? 's' : ''} in this session
                  </span>
                  <button className="btn btn--ghost btn--sm" onClick={() => setShowAddWorkout(false)}>
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}

        {workouts.length === 0 ? (
          <div className="sd-empty">
            <div className="sd-empty__icon"><Dumbbell size={40} /></div>
            <h3 className="sd-empty__title">No workouts added yet</h3>
            <p className="sd-empty__desc">
              This session doesn't have any workouts yet.
              {isCoach && ' Edit it to add exercises.'}
            </p>
            <Link to="/sessions" className="btn btn--ghost btn--sm" style={{ marginTop: 16 }}>
              <ArrowLeft size={14} /> Back to Sessions
            </Link>
          </div>
        ) : (
          <div className="sd-workout-list">
            {/* Header row */}
            <div className="sd-list-header">
              <span className="sd-list-header__num">#</span>
              <span style={{ flex: 1 }}>Exercise</span>
              <span>Sets × Reps</span>
              <span>Kcal</span>
              <span style={{ width: 32 }} />
            </div>

            {workouts.map((w, i) => (
                <Link
                  key={w._id || i}
                  to={`/workouts/${w._id}`}
                  state={{ fromSession: { _id: session._id, name: session.name, workouts: session.workouts } }}
                  className="sd-workout-row"
                >
                  <div className="sd-workout-row__num">{i + 1}</div>

                  <div className="sd-workout-row__thumb">
                    {w.thumbnail
                      ? <img src={mediaUrl(w.thumbnail)} alt={w.name} />
                      : <Dumbbell size={18} />
                    }
                    {w.videoUrl && (
                      <div className="sd-workout-row__play">
                        <Play size={8} fill="white" />
                      </div>
                    )}
                  </div>

                  <div className="sd-workout-row__info">
                    <div className="sd-workout-row__name">{w.name}</div>
                    {w.createdBy?.name && (
                      <div className="sd-workout-row__by">by {w.createdBy.name}</div>
                    )}
                  </div>

                  <div className="sd-workout-row__sets">
                    <Repeat size={12} />
                    {w.sets} × {w.reps}
                  </div>

                  <div className="sd-workout-row__kcal">
                    <Flame size={12} />
                    {w.caloriesBurn}
                  </div>

                  <ChevronRight size={16} className="sd-workout-row__arrow" />

                  {isCoach && (
                    <button
                      className="sd-workout-row__remove"
                      title="Remove from session"
                      disabled={mutating}
                      onClick={e => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleRemoveWorkout(w._id);
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
              </Link>
            ))}

            {/* Totals footer */}
            <div className="sd-list-footer">
              <span style={{ flex: 1, fontWeight:'bold' , color: '#000'}}>Session Total</span>
              <div className="sd-list-footer__chip" style={{ background: '#dbeafe', color: '#1d4ed8' }}>
                <Repeat size={12} /> {totalSets} sets
              </div>
              <div className="sd-list-footer__chip" style={{ background: '#fee2e2', color: '#dc2626' }}>
                <Flame size={12} /> {totalKcal} kcal
              </div>
              <span style={{ width: 32 }} />
            </div>
          </div>
        )}
      </div>

      {/* ── Bottom CTA strip ── */}
      {workouts.length > 0 && (
        <div className="sd-cta-strip">
          <div className="container sd-cta-inner">
            <div>
              <div className="sd-cta-title">Ready to start?</div>
              <div className="sd-cta-sub">
                {workouts.length} exercises · {totalKcal} kcal · ~{estMinutes} min
              </div>
            </div>
            <Link
                to={`/workouts/${workouts[0]._id}`}
                state={{ fromSession: { _id: session._id, name: session.name, workouts: session.workouts } }}
                className="btn btn--primary"
              >
              <Play size={15} /> Start with {workouts[0].name}
            </Link>
          </div>
          {/* ── Add Workout Modal ── */}
          
        </div>
      )}

      <style>{`
        .sd-page {
          padding-top: 72px; min-height: 100vh;
          background: var(--stone); padding-bottom: 80px;
        }

        /* ── Breadcrumb ── */
        .sd-breadcrumb {
          background: white; border-bottom: 1px solid var(--border);
          padding: 14px 0; position: sticky; top: 72px; z-index: 50;
        }
        .sd-breadcrumb .container {
          display: flex; align-items: center; gap: 10px; font-size: .88rem;
        }
        .sd-back {
          display: flex; align-items: center; gap: 6px;
          color: var(--green-700); font-weight: 500;
          transition: gap var(--transition);
        }
        .sd-back:hover { gap: 10px; }
        .sd-breadcrumb__sep { color: var(--border); }
        .sd-breadcrumb__cur {
          color: var(--mid); white-space: nowrap;
          overflow: hidden; text-overflow: ellipsis; max-width: 300px;
        }

        /* ── Hero ── */
        .hero-wrap{
          display: flex; justify-content: space-between;
          padding-top: 52px; overflow: hidden;
        }
        .sd-hero{
          flex-basis: 1;
        }
        .sd-img{
          flex-basis: 2;
        }
        .sd-hero__bg-img {
          margin-top: 88px;
          object-fit: cover; opacity: 1;
          border-radius: var(--radius-md);
          transform: translate(-50%, -50%);
        }
        .sd-hero__overlay {
          position: absolute; inset: 0;
        }
        .sd-hero__inner {
          position: relative; z-index: 1;
          display: flex; align-items: flex-start;
          justify-content: space-between; gap: 16px; flex-wrap: wrap;
        }
        .sd-hero__intensity-pill {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 5px 14px; border-radius: 100px;
          font-size: .8rem; font-weight: 700;
          border: 1.5px solid currentColor; margin-bottom: 14px;
        }
        .sd-hero__title {
          font-family: var(--ff-display);
          font-size: clamp(1.8rem, 3.5vw, 2.8rem);
          font-weight: 900; line-height: 1.1; color: var(--charcoal);
          margin-bottom: 10px;
        }
        .sd-hero__by { font-size: .88rem; color: var(--mid); }
        .sd-hero__by strong { color: var(--charcoal); }
        .sd-delete-btn {
          color: #dc2626 !important; border-color: #fecaca !important;
          background: rgba(255,255,255,.7) !important;
          backdrop-filter: blur(4px); flex-shrink: 0; margin-top: 4px;
        }
        .sd-delete-btn:hover { background: #fee2e2 !important; }

        /* ── Stats strip ── */
        .sd-stats-strip {
          padding: 0;overflow-x: auto;
        }
        .sd-stats-row {
          display: flex; align-items: stretch; min-width: max-content;
          background-color: white;
          margin-top: 12px;
          border-radius: var(--radius-md);
        }
        .sd-stat {
          display: flex; flex-direction: column; align-items: center;
          gap: 6px; padding: 20px 32px;
          border-right: 1px solid var(--border);
          flex: 1; min-width: 100px;
        }
        .sd-stat:last-child { border-right: none; }
        .sd-stat__icon {
          width: 36px; height: 36px; border-radius: var(--radius-md);
          display: flex; align-items: center; justify-content: center;
        }
        .sd-stat__val {
          font-family: var(--ff-mono); font-size: 1.3rem;
          font-weight: 700; color: var(--charcoal); line-height: 1;
        }
        .sd-stat__unit { font-size: .72rem; color: var(--muted); font-weight: 500; text-align: center; }

        /* ── Intensity bar ── */
        .sd-intensity-bar-wrap {
          display: flex; align-items: center; gap: 12px;
          padding: 16px 0; border-bottom: 1px solid var(--border);
          margin-bottom: 36px;
        }
        .sd-intensity-bar-label { font-size: .82rem; color: var(--muted); white-space: nowrap; }
        .sd-intensity-bar-track {
          flex: 1; height: 8px; background: var(--border); border-radius: 4px; overflow: hidden;
        }
        .sd-intensity-bar-fill {
          height: 100%; border-radius: 4px;
          transition: width .6s cubic-bezier(.4,0,.2,1);
        }

        /* ── Workout list section ── */
        .sd-workouts-section { padding-top: 0; }
        .sd-workouts-header {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 16px;
        }
        .sd-workouts-title {
          display: flex; align-items: center; gap: 8px;
          font-family: var(--ff-display); font-size: 1.25rem; font-weight: 800;
          color: var(--charcoal);
        }
        .sd-workouts-count {
          font-size: .82rem; color: var(--muted);
          background: white; border: 1.5px solid var(--border);
          padding: 4px 12px; border-radius: 100px;
        }

        /* ── List header ── */
        .sd-list-header {
          display: flex; align-items: center; gap: 14px;
          padding: 8px 16px; margin-bottom: 6px;
          font-size: .72rem; font-weight: 600; text-transform: uppercase;
          letter-spacing: .06em; color: var(--muted);
        }
        .sd-list-header__num { width: 28px; flex-shrink: 0; }

        /* ── Workout rows ── */
        .sd-workout-list {
          display: flex; flex-direction: column; gap: 8px;
          background: white; border-radius: var(--radius-md);
          border: 1.5px solid var(--border);
          overflow: hidden; box-shadow: var(--shadow-sm);
        }
        .sd-workout-row {
          display: flex; align-items: center; gap: 14px;
          padding: 14px 16px; cursor: pointer; text-decoration: none;
          color: inherit; transition: all var(--transition);
          border-bottom: 1px solid var(--border);
          animation: fadeUp .3s ease both;
        }
        .sd-workout-row:last-of-type { border-bottom: none; }
        .sd-workout-row:hover {
          background: var(--green-50);
        }
        .sd-workout-row:hover .sd-workout-row__arrow {
          transform: translateX(4px); color: var(--green-600);
        }
        .sd-workout-row:hover .sd-workout-row__num {
          background: var(--green-600); color: white;
        }

        /* Number badge */
        .sd-workout-row__num {
          width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0;
          background: var(--green-100); color: var(--green-800);
          display: flex; align-items: center; justify-content: center;
          font-size: .78rem; font-weight: 700; font-family: var(--ff-mono);
          transition: all var(--transition);
        }

        /* Thumbnail */
        .sd-workout-row__thumb {
          width: 52px; height: 52px; border-radius: var(--radius-md);
          background: var(--green-100); color: var(--green-300);
          display: flex; align-items: center; justify-content: center;
          overflow: hidden; flex-shrink: 0; position: relative;
        }
        .sd-workout-row__thumb img {
          width: 100%; height: 100%; object-fit: cover;
        }
        .sd-workout-row__play {
          position: absolute; inset: 0;
          background: rgba(0,0,0,.35);
          display: flex; align-items: center; justify-content: center;
        }

        /* Info */
        .sd-workout-row__info { flex: 1; min-width: 0; }
        .sd-workout-row__name {
          font-weight: 700; font-size: .97rem; color: var(--charcoal);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .sd-workout-row__by {
          font-size: .76rem; color: var(--muted); margin-top: 2px;
        }

        /* Sets chip */
        .sd-workout-row__sets {
          display: flex; align-items: center; gap: 4px;
          font-size: .8rem; font-family: var(--ff-mono); font-weight: 600;
          color: var(--mid); background: var(--stone);
          padding: 5px 10px; border-radius: 8px; flex-shrink: 0;
          border: 1px solid var(--border);
        }

        /* Kcal chip */
        .sd-workout-row__kcal {
          display: flex; align-items: center; gap: 4px;
          font-size: .8rem; font-family: var(--ff-mono); font-weight: 600;
          color: #dc2626; background: #fee2e2;
          padding: 5px 10px; border-radius: 8px; flex-shrink: 0;
        }

        /* Arrow */
        .sd-workout-row__arrow {
          color: var(--muted); flex-shrink: 0;
          transition: all var(--transition);
        }

        /* List footer totals */
        .sd-list-footer {
          display: flex; align-items: center; gap: 14px;
          padding: 14px 16px;
          background: var(--stone); border-top: 2px solid var(--border);
          font-size: .84rem; font-weight: 700; color: var(--mid);
        }
        .sd-list-footer__chip {
          display: flex; align-items: center; gap: 4px;
          padding: 5px 12px; border-radius: 8px;
          font-size: .8rem; font-weight: 700; font-family: var(--ff-mono);
          flex-shrink: 0;
        }

        /* ── Empty state ── */
        .sd-empty {
          text-align: center; padding: 60px 20px;
          background: white; border-radius: var(--radius-xl);
          border: 1.5px solid var(--border);
        }
        .sd-empty__icon {
          width: 72px; height: 72px; border-radius: 50%;
          background: var(--green-100); color: var(--green-300);
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 20px;
        }
        .sd-empty__title {
          font-family: var(--ff-display); font-size: 1.3rem; font-weight: 700;
          margin-bottom: 8px;
        }
        .sd-empty__desc { font-size: .92rem; color: var(--muted); max-width: 340px; margin: 0 auto; }

        /* ── CTA strip ── */
        .sd-cta-strip {
          position: fixed; bottom: 0; left: 0; right: 0; z-index: 40;
        }
        .sd-cta-inner {
          display: flex; align-items: center;
          justify-content: space-between; gap: 16px; flex-wrap: wrap;
          background: var(--green-900);
          border-top: 1px solid var(--green-800);
          padding: 14px 16px;
          border-radius: var(--radius-md);
        }
        .sd-cta-title {
          font-weight: 700; color: white; font-size: 1rem;
        }
        .sd-cta-sub { font-size: .82rem; color: var(--green-300); margin-top: 2px; }

        /* Adjust page padding when CTA strip is showing */
        .sd-page { padding-bottom: 100px; }

        @media (max-width: 640px) {
          .sd-hero__bg-img {width: 98%;}
          .sd-list-header { display: none; }
          .sd-workout-row__sets { display: none; }
          .sd-workout-row { padding: 12px; }
          .sd-stat { padding: 16px 18px; }
        }
        /* ── Remove button on workout row ── */
        .sd-workout-row__remove {
          background: none; border: none; cursor: pointer;
          color: var(--muted); padding: 6px; border-radius: 6px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; opacity: 0;
          transition: all var(--transition);
        }
        .sd-workout-row:hover .sd-workout-row__remove { opacity: 1; }
        .sd-workout-row__remove:hover {
          background: #fee2e2; color: #dc2626;
        }
        .sd-workout-row__remove:disabled { opacity: .3; cursor: not-allowed; }

        /* ── Add Workout Modal ── */
        .sd-modal-overlay {
          position: fixed; inset: 0; z-index: 200;
          background: rgba(0,0,0,.45); backdrop-filter: blur(4px);
          display: flex; align-items: center; justify-content: center;
          padding: 20px;
          animation: fadeIn .15s ease;
        }
        .sd-modal {
          background: white; border-radius: var(--radius-xl);
          width: 100%; max-width: 520px;
          box-shadow: var(--shadow-lg);
          display: flex; flex-direction: column;
          max-height: 85vh; overflow: hidden;
          animation: fadeUp .2s ease;
        }

        /* Modal header */
        .sd-modal-head {
          display: flex; align-items: flex-start; justify-content: space-between;
          padding: 24px 24px 16px; gap: 12px;
          border-bottom: 1px solid var(--border);
        }
        .sd-modal-title {
          font-family: var(--ff-display); font-size: 1.2rem; font-weight: 800;
          color: var(--charcoal); margin-bottom: 3px;
        }
        .sd-modal-sub { font-size: .82rem; color: var(--muted); }
        .sd-modal-close {
          background: var(--stone); border: none; cursor: pointer;
          width: 30px; height: 30px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: .85rem; color: var(--mid); flex-shrink: 0;
          transition: background var(--transition);
        }
        .sd-modal-close:hover { background: var(--border); }

        /* Search */
        .sd-modal-search {
          display: flex; align-items: center; gap: 10px;
          padding: 12px 16px; border-bottom: 1px solid var(--border);
          background: var(--stone);
        }
        .sd-modal-search input {
          flex: 1; border: none; outline: none; background: transparent;
          font-size: .93rem; font-family: var(--ff-body); color: var(--charcoal);
        }

        /* Workout list */
        .sd-modal-list {
          flex: 1; overflow-y: auto; padding: 8px 0;
          overscroll-behavior: contain;
        }
        .sd-modal-list::-webkit-scrollbar { width: 5px; }
        .sd-modal-list::-webkit-scrollbar-thumb { background: var(--green-200); border-radius: 3px; }

        .sd-modal-row {
          display: flex; align-items: center; gap: 12px;
          padding: 11px 20px; border-bottom: 1px solid var(--border);
          transition: background var(--transition);
        }
        .sd-modal-row:last-child { border-bottom: none; }
        .sd-modal-row:hover { background: var(--stone); }
        .sd-modal-row--added { background: var(--green-50); }
        .sd-modal-row--added:hover { background: var(--green-50); }

        .sd-modal-row__thumb {
          width: 44px; height: 44px; border-radius: var(--radius-md); flex-shrink: 0;
          background: var(--green-100); color: var(--green-300);
          display: flex; align-items: center; justify-content: center;
          overflow: hidden;
        }
        .sd-modal-row__thumb img { width: 100%; height: 100%; object-fit: cover; }

        .sd-modal-row__info { flex: 1; min-width: 0; }
        .sd-modal-row__name {
          font-weight: 600; font-size: .9rem; color: var(--charcoal);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .sd-modal-row__meta {
          display: flex; gap: 12px; margin-top: 3px;
          font-size: .75rem; color: var(--muted); font-family: var(--ff-mono);
        }
        .sd-modal-row__meta span { display: flex; align-items: center; gap: 3px; }

        .sd-modal-row__added-badge {
          font-size: .75rem; font-weight: 700; color: var(--green-700);
          background: var(--green-100); padding: 4px 10px; border-radius: 100px;
          flex-shrink: 0; white-space: nowrap;
        }

        /* Footer */
        .sd-modal-footer {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 20px; border-top: 1px solid var(--border);
          background: var(--stone);
        }
      `}</style>
    </div>
  );
}
