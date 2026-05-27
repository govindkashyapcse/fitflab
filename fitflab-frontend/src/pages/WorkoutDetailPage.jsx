import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft, Dumbbell, Flame, Repeat, Play, Pause, Volume2, VolumeX,
  Maximize2, Edit2, Save, X, Trash2, Calendar, CheckCircle,
  Clock, ChevronRight, RotateCcw, AlertCircle, Plus
} from 'lucide-react';
import {
  getWorkout, getWorkouts, updateWorkout, deleteWorkout,
  createWorkoutLog, getWorkoutLogs, deleteWorkoutLog
} from '../api/api';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner, Modal, Badge } from '../components/UI';
import FileUploader from '../components/FileUploader';
import { mediaUrl } from '../utils/mediaUrl';

/* ── helpers ── */
const fmt = iso => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtRel = iso => {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d === 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 7)  return `${d} days ago`;
  return fmt(iso);
};

export default function WorkoutDetailPage() {
  const { id }        = useParams();
  const navigate      = useNavigate();
  const { user }      = useAuth();
  const location  = useLocation();
  const fromSession = location.state?.fromSession ?? null;
  const isCoach       = user?.role === 'coach' || user?.role === 'admin';
  const isAthlete     = user?.role === 'athlete';

  /* data */
  const [workout, setWorkout]     = useState(null);
  const [related, setRelated]     = useState([]);
  const [logs, setLogs]           = useState([]);
  const [totalCal, setTotalCal]   = useState(0);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');

  /* edit */
  const [editing, setEditing]     = useState(false);
  const [editForm, setEditForm]   = useState({});
  const [editThumb, setEditThumb] = useState('');
  const [editVideo, setEditVideo] = useState('');
  const [saving, setSaving]       = useState(false);
  const [saveMsg, setSaveMsg]     = useState('');

  /* log */
  const [showLog, setShowLog]     = useState(false);
  const [logDate, setLogDate]     = useState(new Date().toISOString().split('T')[0]);
  const [logMsg, setLogMsg]       = useState('');
  const [logLoading, setLogLoading] = useState(false);

  /* video player */
  const videoRef  = useRef(null);
  const [playing, setPlaying]     = useState(false);
  const [muted, setMuted]         = useState(false);
  const [vidProgress, setVidProgress] = useState(0);
  const [duration, setDuration]   = useState(0);

  /* fetch */
  useEffect(() => {
    setLoading(true);
    Promise.all([
      getWorkout(id),
      getWorkouts(),
      isAthlete ? getWorkoutLogs() : Promise.resolve(null),
    ]).then(([wRes, allRes, logRes]) => {
      const w = wRes.data.data;
      setWorkout(w);
      setEditForm({ name: w.name, reps: w.reps, sets: w.sets, caloriesBurn: w.caloriesBurn });
      setEditThumb(w.thumbnail || '');
      setEditVideo(w.videoUrl || '');

      const others = (allRes.data.data || []).filter(x => x._id !== id);
      setRelated(others.slice(0, 4));

      if (logRes) {
        const allLogs = logRes.data.data?.logs || [];
        const myLogs  = allLogs.filter(l => l.workoutId === id || l.workout?._id === id);
        setLogs(myLogs);
        setTotalCal(logRes.data.data?.totalCaloriesBurned || 0);
      }
    }).catch(() => setError('Failed to load workout.')).finally(() => setLoading(false));
  }, [id]);

  /* video controls */
  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    playing ? v.pause() : v.play();
    setPlaying(!playing);
  };
  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };
  const onTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setVidProgress((v.currentTime / v.duration) * 100);
  };
  const onLoadedMeta = () => setDuration(videoRef.current?.duration || 0);
  const onSeek = e => {
    const v = videoRef.current;
    if (!v) return;
    const rect = e.currentTarget.getBoundingClientRect();
    v.currentTime = ((e.clientX - rect.left) / rect.width) * v.duration;
  };
  const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  /* save edit */
  const handleSave = async () => {
    setSaving(true); setSaveMsg('');
    try {
      const body = {
        name: editForm.name,
        reps: +editForm.reps,
        sets: +editForm.sets,
        caloriesBurn: +editForm.caloriesBurn,
        ...(editThumb && { thumbnail: editThumb }),
        ...(editVideo && { videoUrl: editVideo }),
      };
      const res = await updateWorkout(id, body);
      setWorkout(res.data.data);
      setSaveMsg('✓ Saved!');
      setEditing(false);
    } catch (e) {
      setSaveMsg(e.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  /* delete */
  const handleDelete = async () => {
    if (!confirm('Permanently delete this workout?')) return;
    await deleteWorkout(id);
    navigate('/workouts');
  };

  /* log workout */
  const handleLog = async () => {
    setLogLoading(true); setLogMsg('');
    try {
      const res = await createWorkoutLog({ workoutId: id, date: new Date(logDate).toISOString() });
      setLogMsg('✓ Logged successfully!');
      // add to local list
      setLogs(l => [res.data.data || { workoutId: id, date: logDate, _id: Date.now() }, ...l]);
      setTimeout(() => setShowLog(false), 1200);
    } catch (e) {
      setLogMsg(e.response?.data?.message || 'Failed to log');
    } finally { setLogLoading(false); }
  };

  /* delete log */
  const handleDeleteLog = async logId => {
    await deleteWorkoutLog(logId);
    setLogs(l => l.filter(x => x._id !== logId));
  };

  if (loading) return <div style={{ paddingTop: 80 }}><LoadingSpinner /></div>;
  if (error || !workout) return (
    <div style={{ paddingTop: 120, textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: 16 }}>⚠️</div>
      <p style={{ color: 'var(--muted)' }}>{error || 'Workout not found'}</p>
      <Link to="/workouts" className="btn btn--primary" style={{ marginTop: 20, display: 'inline-flex', gap: 6 }}>
        <ArrowLeft size={16} /> Back to Workouts
      </Link>
    </div>
  );

  return (
    <div className="wd-page">

      {/* ── Top breadcrumb ── */}
      {/* <div className="wd-breadcrumb">
        <div className="container">
          <Link to="/workouts" className="wd-back">
            <ArrowLeft size={16} /> All Workouts
          </Link>
          <span className="wd-breadcrumb__sep">/</span>
          <span className="wd-breadcrumb__cur">{workout.name}</span>
        </div>
      </div> */}

      <div className="container wd-body">
        <div className="wd-main">

          {/* ── Media panel ── */}
          <div className="wd-media-card">
            {workout.videoUrl ? (
              <div className="wd-video-wrap">
                <video
                  ref={videoRef}
                  src={mediaUrl(workout.videoUrl)}
                  className="wd-video"
                  onTimeUpdate={onTimeUpdate}
                  onLoadedMetadata={onLoadedMeta}
                  onEnded={() => setPlaying(false)}
                  onClick={togglePlay}
                  playsInline
                />

                {/* Play overlay */}
                {!playing && (
                  <button className="wd-play-btn" onClick={togglePlay} aria-label="Play">
                    <Play size={28} fill="white" />
                  </button>
                )}

                {/* Controls bar */}
                <div className="wd-controls">
                  <button className="wd-ctrl-btn" onClick={togglePlay}>
                    {playing ? <Pause size={16} /> : <Play size={16} />}
                  </button>

                  <div className="wd-seek" onClick={onSeek}>
                    <div className="wd-seek__track">
                      <div className="wd-seek__fill" style={{ width: `${vidProgress}%` }} />
                      <div className="wd-seek__thumb" style={{ left: `${vidProgress}%` }} />
                    </div>
                  </div>

                  <span className="wd-time">
                    {fmtTime((vidProgress / 100) * duration)} / {fmtTime(duration)}
                  </span>

                  <button className="wd-ctrl-btn" onClick={toggleMute}>
                    {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>

                  <button className="wd-ctrl-btn"
                    onClick={() => videoRef.current?.requestFullscreen()}>
                    <Maximize2 size={16} />
                  </button>
                </div>
              </div>
            ) : workout.thumbnail ? (
              <div className="wd-thumb-wrap">
                <img src={mediaUrl(workout.thumbnail)} alt={workout.name} className="wd-thumb-img" />
                <div className="wd-thumb-badge"><Dumbbell size={14} /> No video yet</div>
              </div>
            ) : (
              <div className="wd-thumb-placeholder">
                <Dumbbell size={56} />
                <p>No media available</p>
              </div>
            )}
          </div>

          {/* ── Info / Edit panel ── */}
          <div className="wd-info-card">
            {!editing ? (
              <>
                <div className="wd-info-head">
                  <div>
                    <h1 className="wd-title">{workout.name}</h1>
                    <p className="wd-by">
                      Created by <strong>{workout.createdBy?.name || 'Coach'}</strong>
                      {workout.createdAt && <> · {fmt(workout.createdAt)}</>}
                    </p>
                  </div>
                  {isCoach && (
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                      <button className="btn btn--ghost btn--sm" onClick={() => setEditing(true)}>
                        <Edit2 size={14} /> Edit
                      </button>
                      <button className="btn btn--ghost btn--sm"
                        style={{ color: '#dc2626', borderColor: '#fecaca' }}
                        onClick={handleDelete}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Stat chips */}
                <div className="wd-chips">
                  <div className="wd-chip">
                    <div className="wd-chip__icon" style={{ background: '#dcfce7', color: '#166534' }}>
                      <Repeat size={18} />
                    </div>
                    <div>
                      <div className="wd-chip__val">{workout.sets} sets</div>
                      <div className="wd-chip__key">per session</div>
                    </div>
                  </div>
                  <div className="wd-chip">
                    <div className="wd-chip__icon" style={{ background: '#dbeafe', color: '#1d4ed8' }}>
                      <RotateCcw size={18} />
                    </div>
                    <div>
                      <div className="wd-chip__val">{workout.reps} reps</div>
                      <div className="wd-chip__key">per set</div>
                    </div>
                  </div>
                  <div className="wd-chip">
                    <div className="wd-chip__icon" style={{ background: '#fee2e2', color: '#dc2626' }}>
                      <Flame size={18} />
                    </div>
                    <div>
                      <div className="wd-chip__val">{workout.caloriesBurn} kcal</div>
                      <div className="wd-chip__key">per session</div>
                    </div>
                  </div>
                  <div className="wd-chip">
                    <div className="wd-chip__icon" style={{ background: '#fef9c3', color: '#854d0e' }}>
                      <CheckCircle size={18} />
                    </div>
                    <div>
                      <div className="wd-chip__val">{workout.sets * workout.reps} reps</div>
                      <div className="wd-chip__key">total volume</div>
                    </div>
                  </div>
                </div>

                {/* Athlete progress summary */}
                {isAthlete && logs.length > 0 && (
                  <div className="wd-my-progress">
                    <div className="wd-my-progress__label">Your progress with this workout</div>
                    <div className="wd-my-progress__stats">
                      <div>
                        <span className="wd-my-progress__val">{logs.length}</span>
                        <span className="wd-my-progress__key">sessions logged</span>
                      </div>
                      <div>
                        <span className="wd-my-progress__val">{workout.caloriesBurn * logs.length}</span>
                        <span className="wd-my-progress__key">kcal burned</span>
                      </div>
                      <div>
                        <span className="wd-my-progress__val">{fmtRel(logs[0]?.date || logs[0]?.createdAt)}</span>
                        <span className="wd-my-progress__key">last session</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Log button */}
                {isAthlete && (
                  <button className="btn btn--primary wd-log-btn"
                    onClick={() => { setShowLog(true); setLogMsg(''); }}>
                    <Plus size={16} /> Log This Workout
                  </button>
                )}
              </>
            ) : (
              /* ── Edit mode ── */
              <div className="wd-edit">
                <div className="wd-edit-head">
                  <h2 className="wd-edit-title">Edit Workout</h2>
                  <button className="btn btn--ghost btn--sm" onClick={() => { setEditing(false); setSaveMsg(''); }}>
                    <X size={14} /> Cancel
                  </button>
                </div>

                <div className="wd-edit-grid">
                  <div className="field" style={{ gridColumn: '1 / -1' }}>
                    <label className="field__label">Workout Name</label>
                    <input className="field__input" value={editForm.name}
                      onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                  </div>
                  {[['sets','Sets',1],['reps','Reps',1],['caloriesBurn','Calories Burned',1]].map(([k,l,min]) => (
                    <div key={k} className="field">
                      <label className="field__label">{l}</label>
                      <input className="field__input" type="number" min={min}
                        value={editForm[k]}
                        onChange={e => setEditForm(f => ({ ...f, [k]: e.target.value }))} />
                    </div>
                  ))}
                </div>

                <div className="wd-edit-uploads">
                  <FileUploader
                    folder="workout_thumbnail"
                    accept="image/*"
                    label="Thumbnail Image"
                    currentUrl={mediaUrl(editThumb)}
                    onUploaded={key => setEditThumb(key)}
                    maxMB={10}
                  />
                  <FileUploader
                    folder="workout_video"
                    accept="video/*"
                    label="Demo Video"
                    currentUrl={mediaUrl(editVideo)}
                    onUploaded={key => setEditVideo(key)}
                    maxMB={200}
                  />
                </div>

                {saveMsg && (
                  <div className={`fu-msg ${saveMsg.startsWith('✓') ? 'fu-msg--ok' : 'fu-msg--err'}`}>
                    {saveMsg.startsWith('✓') ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
                    {saveMsg}
                  </div>
                )}

                <button className="btn btn--primary" onClick={handleSave} disabled={saving}
                  style={{ alignSelf: 'flex-start' }}>
                  {saving ? 'Saving…' : <><Save size={15} /> Save Changes</>}
                </button>
              </div>
            )}
          </div>

          {/* ── Log history (athlete) ── */}
          {isAthlete && (
            <div className="wd-logs-card">
              <div className="wd-logs-head">
                <div className="wd-section-title">
                  <Calendar size={18} /> Workout History
                </div>
                {logs.length > 0 && (
                  <span style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
                    {logs.length} session{logs.length !== 1 ? 's' : ''} logged
                  </span>
                )}
              </div>

              {logs.length === 0 ? (
                <div className="wd-logs-empty">
                  <Clock size={32} />
                  <p>No sessions logged yet.<br />Log your first session above!</p>
                </div>
              ) : (
                <div className="wd-log-list">
                  {logs.map((log, i) => (
                    <div key={log._id || i} className="wd-log-row">
                      <div className="wd-log-row__dot" />
                      <div className="wd-log-row__body">
                        <div className="wd-log-row__date">
                          {fmtRel(log.date || log.createdAt)}
                        </div>
                        <div className="wd-log-row__detail">
                          <Flame size={12} /> {workout.caloriesBurn} kcal burned
                        </div>
                      </div>
                      <button className="wd-log-row__del"
                        onClick={() => handleDeleteLog(log._id)}
                        title="Remove log">
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Sidebar: related workouts ── */}
        {/* ── Sidebar: session context (only when navigated from a session) ── */}
        {fromSession && fromSession.workouts?.length > 0 && (
          <aside className="wd-sidebar" style={{ marginBottom: 0 }}>
            <div className="wd-session-ctx-card">
              {/* Header */}
              <div className="wd-session-ctx-head">
                <div className="wd-session-ctx-icon">
                  <Repeat size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="wd-session-ctx-label">Part of session</div>
                  <div className="wd-session-ctx-name">{fromSession.name}</div>
                </div>
                <Link
                  to={`/sessions/${fromSession._id}`}
                  className="wd-session-ctx-link"
                >
                  View session
                </Link>
              </div>

              {/* Exercise list */}
              <div className="wd-session-ctx-list">
                {fromSession.workouts.map((w, i) => {
                  const isCurrent = w._id === id;
                  return (
                    <Link
                      key={w._id || i}
                      to={`/workouts/${w._id}`}
                      state={{ fromSession }}
                      className={`wd-session-ctx-row${isCurrent ? ' wd-session-ctx-row--active' : ''}`}
                    >
                      {/* Step number */}
                      <div className={`wd-session-ctx-num${isCurrent ? ' wd-session-ctx-num--active' : ''}`}>
                        {isCurrent
                          ? <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'white' }} />
                          : i + 1
                        }
                      </div>

                      {/* Thumbnail */}
                      <div className="wd-session-ctx-thumb">
                        {w.thumbnail
                          ? <img src={mediaUrl(w.thumbnail)} alt={w.name} />
                          : <Dumbbell size={14} />
                        }
                      </div>

                      {/* Info */}
                      <div className="wd-session-ctx-info">
                        <div className="wd-session-ctx-wname">{w.name}</div>
                        <div className="wd-session-ctx-wmeta">
                          {w.sets}×{w.reps} · {w.caloriesBurn} kcal
                        </div>
                      </div>

                      {/* Current indicator or arrow */}
                      {isCurrent
                        ? <span className="wd-session-ctx-badge">Now</span>
                        : <ChevronRight size={13} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                      }
                    </Link>
                  );
                })}
              </div>

              {/* Prev / Next navigation */}
              {(() => {
                const idx  = fromSession.workouts.findIndex(w => w._id === id);
                const prev = fromSession.workouts[idx - 1];
                const next = fromSession.workouts[idx + 1];
                return (
                  <div className="wd-session-ctx-nav">
                    {prev ? (
                      <Link
                        to={`/workouts/${prev._id}`}
                        state={{ fromSession }}
                        className="btn btn--ghost btn--sm wd-session-ctx-nav-btn"
                      >
                        <ArrowLeft size={13} /> Prev
                      </Link>
                    ) : (
                      <span />
                    )}
                    <span className="wd-session-ctx-nav-pos">
                      {fromSession.workouts.findIndex(w => w._id === id) + 1}
                      {' / '}
                      {fromSession.workouts.length}
                    </span>
                    {next ? (
                      <Link
                        to={`/workouts/${next._id}`}
                        state={{ fromSession }}
                        className="btn btn--primary btn--sm wd-session-ctx-nav-btn"
                      >
                        Next <ChevronRight size={13} />
                      </Link>
                    ) : (
                      <Link
                        to={`/sessions/${fromSession._id}`}
                        className="btn btn--primary btn--sm wd-session-ctx-nav-btn"
                        style={{ background: 'var(--green-800)' }}
                      >
                        Done <CheckCircle size={13} />
                      </Link>
                    )}
                  </div>
                );
              })()}
            </div>
          </aside>
        )}
        {related.length > 0 && (
          <aside className="wd-sidebar">
            <div className="wd-section-title" style={{ marginBottom: 16 }}>
              <Dumbbell size={18} /> More Workouts
            </div>
            <div className="wd-related-list">
              {related.map(w => (
                <Link key={w._id} to={`/workouts/${w._id}`} className="wd-related-card">
                  <div className="wd-related-thumb">
                    {w.thumbnail
                      ? <img src={mediaUrl(w.thumbnail)} alt={w.name} />
                      : <Dumbbell size={18} />
                    }
                  </div>
                  <div className="wd-related-info">
                    <div className="wd-related-name">{w.name}</div>
                    <div className="wd-related-meta">
                      <span><Repeat size={11} /> {w.sets}×{w.reps}</span>
                      <span><Flame size={11} /> {w.caloriesBurn} kcal</span>
                    </div>
                  </div>
                  <ChevronRight size={16} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                </Link>
              ))}
            </div>

            {/* Quick stat card */}
            {/* <div className="wd-tip-card">
              <div className="wd-tip-card__head">💡 Pro Tip</div>
              <p className="wd-tip-card__body">
                Combine {workout.name} with cardio for maximum fat burn.
                Aim for {workout.sets} sets with 60s rest between each.
              </p>
            </div> */}
          </aside>
        )}
      </div>

      {/* ── Log Modal ── */}
      <Modal open={showLog} onClose={() => setShowLog(false)} title={`Log: ${workout.name}`}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="wd-log-modal-preview">
            <div className="wd-log-modal-icon"><Dumbbell size={22} /></div>
            <div>
              <div style={{ fontWeight: 700 }}>{workout.name}</div>
              <div style={{ fontSize: '.84rem', color: 'var(--muted)' }}>
                {workout.sets} sets · {workout.reps} reps · {workout.caloriesBurn} kcal
              </div>
            </div>
          </div>

          <div className="field">
            <label className="field__label">Session Date</label>
            <input className="field__input" type="date" value={logDate}
              max={new Date().toISOString().split('T')[0]}
              onChange={e => setLogDate(e.target.value)} />
          </div>

          {logMsg && (
            <div className={`fu-msg ${logMsg.startsWith('✓') ? 'fu-msg--ok' : 'fu-msg--err'}`}>
              {logMsg.startsWith('✓') ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
              {logMsg}
            </div>
          )}

          <button className="btn btn--primary" style={{ justifyContent: 'center' }}
            onClick={handleLog} disabled={logLoading}>
            {logLoading ? 'Logging…' : <><CheckCircle size={15} /> Confirm Log</>}
          </button>
        </div>
      </Modal>

      <style>{`
        .wd-page { padding-top: 72px; min-height: 100vh; background: var(--stone); }

        /* Breadcrumb */
        .wd-breadcrumb {
          background: white; border-bottom: 1px solid var(--border);
          padding: 14px 0; position: sticky; top: 72px; z-index: 50;
        }
        .wd-breadcrumb .container {
          display: flex; align-items: center; gap: 10px;
          font-size: .88rem;
        }
        .wd-back {
          display: flex; align-items: center; gap: 6px;
          color: var(--green-700); font-weight: 500; transition: gap var(--transition);
        }
        .wd-back:hover { gap: 10px; }
        .wd-breadcrumb__sep { color: var(--border); }
        .wd-breadcrumb__cur {
          color: var(--mid); white-space: nowrap;
          overflow: hidden; text-overflow: ellipsis; max-width: 280px;
        }

        /* Layout */
        .wd-body {
          display: grid;
          grid-template-columns: 1fr 320px;
          gap: 24px; padding-top: 28px; padding-bottom: 60px;
          align-items: flex-start;
        }
        .wd-main { display: flex; flex-direction: column; gap: 20px; }

        /* Media card */
        .wd-media-card {
          background: var(--charcoal); border-radius: var(--radius-md); overflow: hidden;
          box-shadow: var(--shadow-md);
        }
        .wd-video-wrap { position: relative; background: black; }
        .wd-video { width: 100%; display: block; max-height: 420px; object-fit: contain; }
        .wd-play-btn {
          position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
          width: 64px; height: 64px; border-radius: 50%;
          background: rgba(22,163,74,.9); color: white;
          display: flex; align-items: center; justify-content: center;
          transition: all var(--transition); border: none; cursor: pointer;
        }
        .wd-play-btn:hover { background: var(--green-600); transform: translate(-50%, -50%) scale(1.08); }

        /* Controls */
        .wd-controls {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 16px; background: rgba(0,0,0,.7);
        }
        .wd-ctrl-btn {
          background: none; color: rgba(255,255,255,.85); display: flex; align-items: center;
          padding: 4px; transition: color var(--transition);
        }
        .wd-ctrl-btn:hover { color: white; }
        .wd-seek {
          flex: 1; cursor: pointer; padding: 8px 0;
        }
        .wd-seek__track {
          height: 4px; background: rgba(255,255,255,.2); border-radius: 2px; position: relative;
        }
        .wd-seek__fill {
          position: absolute; left: 0; top: 0; bottom: 0;
          background: var(--green-400); border-radius: 2px; transition: width .1s;
        }
        .wd-seek__thumb {
          position: absolute; top: 50%; transform: translate(-50%, -50%);
          width: 12px; height: 12px; border-radius: 50%; background: var(--green-400);
        }
        .wd-time { font-size: .74rem; color: rgba(255,255,255,.7); font-family: var(--ff-mono); white-space: nowrap; }

        /* Thumb fallback */
        .wd-thumb-wrap { position: relative; }
        .wd-thumb-img { width: 100%; max-height: 380px; object-fit: contain; display: block; background: white; }
        .wd-thumb-badge {
          position: absolute; bottom: 12px; left: 12px;
          background: rgba(0,0,0,.6); color: white; padding: 4px 12px;
          border-radius: 100px; font-size: .78rem; display: flex; align-items: center; gap: 6px;
        }
        .wd-thumb-placeholder {
          height: 260px; display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 12px; color: rgba(255,255,255,.2);
          font-size: .9rem;
        }

        /* Info card */
        .wd-info-card {
          background: white; border-radius: var(--radius-md); padding: 32px;
          border: 1.5px solid var(--border); box-shadow: var(--shadow-sm);
        }
        .wd-info-head { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 24px; align-items: flex-start; }
        .wd-title {
          font-family: var(--ff-display); font-size: 1.8rem; font-weight: 900;
          line-height: 1.15; color: var(--charcoal);
        }
        .wd-by { font-size: .85rem; color: var(--muted); margin-top: 6px; }

        /* Chips */
        .wd-chips {
          display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 24px;
        }
        .wd-chip {
          display: flex; align-items: center; gap: 14px;
          background: var(--stone); border-radius: var(--radius-md); padding: 14px 16px;
        }
        .wd-chip__icon {
          width: 40px; height: 40px; border-radius: var(--radius-sm);
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .wd-chip__val { font-family: var(--ff-mono); font-size: 1.1rem; font-weight: 700; line-height: 1; }
        .wd-chip__key { font-size: .75rem; color: var(--muted); margin-top: 3px; }

        /* Athlete progress */
        .wd-my-progress {
          background: var(--green-50); border: 1.5px solid var(--green-200);
          border-radius: var(--radius-lg); padding: 18px 20px; margin-bottom: 20px;
        }
        .wd-my-progress__label {
          font-size: .78rem; font-weight: 600; text-transform: uppercase;
          letter-spacing: .06em; color: var(--green-700); margin-bottom: 12px;
        }
        .wd-my-progress__stats { display: flex; gap: 24px; }
        .wd-my-progress__val {
          display: block; font-family: var(--ff-mono); font-size: 1.4rem;
          font-weight: 700; color: var(--green-700);
        }
        .wd-my-progress__key { font-size: .75rem; color: var(--mid); }

        /* Log btn */
        .wd-log-btn { display: flex; align-items: center; gap: 8px; padding: 13px 28px; font-size: .97rem; }

        /* Edit mode */
        .wd-edit { display: flex; flex-direction: column; gap: 20px; }
        .wd-edit-head { display: flex; justify-content: space-between; align-items: center; }
        .wd-edit-title { font-family: var(--ff-display); font-size: 1.3rem; font-weight: 700; }
        .wd-edit-grid {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px;
        }
        .wd-edit-uploads { display: flex; flex-direction: column; gap: 20px; }
        .field { display: flex; flex-direction: column; gap: 6px; }
        .field__label { font-size: .84rem; font-weight: 600; color: var(--mid); }
        .field__input {
          padding: 10px 13px; border: 1.5px solid var(--border);
          border-radius: var(--radius-sm); font-size: .93rem; color: var(--charcoal);
          transition: border-color var(--transition), box-shadow var(--transition);
        }
        .field__input:focus {
          outline: none; border-color: var(--green-400);
          box-shadow: 0 0 0 3px rgba(74,222,128,.15);
        }

        /* Logs card */
        .wd-logs-card {
          background: white; border-radius: var(--radius-xl); padding: 28px;
          border: 1.5px solid var(--border);
        }
        .wd-logs-head {
          display: flex; justify-content: space-between; align-items: center;
          margin-bottom: 20px;
        }
        .wd-section-title {
          display: flex; align-items: center; gap: 8px;
          font-family: var(--ff-display); font-size: 1.1rem; font-weight: 700;
          color: var(--charcoal);
        }
        .wd-logs-empty {
          text-align: center; padding: 36px 20px; color: var(--muted);
          display: flex; flex-direction: column; align-items: center; gap: 10px;
        }
        .wd-logs-empty p { line-height: 1.6; }

        /* Log list */
        .wd-log-list {
          display: flex; flex-direction: column; gap: 0;
          border-left: 2px solid var(--green-100); margin-left: 8px; padding-left: 20px;
        }
        .wd-log-row {
          display: flex; align-items: center; gap: 12px;
          padding: 10px 0; border-bottom: 1px solid var(--border); position: relative;
        }
        .wd-log-row:last-child { border-bottom: none; }
        .wd-log-row__dot {
          position: absolute; left: -26px; top: 50%; transform: translateY(-50%);
          width: 10px; height: 10px; border-radius: 50%;
          background: var(--green-400); border: 2px solid white;
          box-shadow: 0 0 0 2px var(--green-200);
        }
        .wd-log-row__body { flex: 1; }
        .wd-log-row__date { font-weight: 600; font-size: .9rem; }
        .wd-log-row__detail {
          display: flex; align-items: center; gap: 4px;
          font-size: .78rem; color: var(--muted); margin-top: 2px;
        }
        .wd-log-row__del {
          background: none; color: var(--muted); padding: 4px; border-radius: 4px;
          transition: all var(--transition); display: flex; align-items: center;
        }
        .wd-log-row__del:hover { background: #fee2e2; color: #dc2626; }

        /* Sidebar */
        .wd-sidebar { display: flex; flex-direction: column; gap: 16px; }
        .wd-related-list { display: flex; flex-direction: column; gap: 10px; }
        .wd-related-card {
          display: flex; align-items: center; gap: 12px;
          background: white; border-radius: var(--radius-md); padding: 12px 14px;
          border: 1.5px solid var(--border); transition: all var(--transition);
        }
        .wd-related-card:hover { border-color: var(--green-200); box-shadow: var(--shadow-md); transform: translateX(4px); }
        .wd-related-thumb {
          width: 52px; height: 52px; border-radius: var(--radius-sm);
          background: var(--green-100); color: var(--green-400);
          display: flex; align-items: center; justify-content: center;
          overflow: hidden; flex-shrink: 0;
        }
        .wd-related-thumb img { width: 100%; height: 100%; object-fit: cover; }
        .wd-related-info { flex: 1; min-width: 0; }
        .wd-related-name {
          font-weight: 600; font-size: .88rem; color: var(--charcoal);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .wd-related-meta {
          display: flex; gap: 10px; margin-top: 3px;
          font-size: .75rem; color: var(--muted); font-family: var(--ff-mono);
        }
        .wd-related-meta span { display: flex; align-items: center; gap: 3px; }

        /* Tip card */
        .wd-tip-card {
          background: var(--green-900); border-radius: var(--radius-lg);
          padding: 20px; color: white;
        }
        .wd-tip-card__head { font-weight: 700; margin-bottom: 8px; font-size: .9rem; }
        .wd-tip-card__body { font-size: .84rem; color: var(--green-200); line-height: 1.65; }

        /* Log modal */
        .wd-log-modal-preview {
          display: flex; align-items: center; gap: 14px;
          background: var(--green-50); border: 1.5px solid var(--green-200);
          border-radius: var(--radius-md); padding: 14px 16px;
        }
        .wd-log-modal-icon {
          width: 44px; height: 44px; border-radius: var(--radius-md);
          background: var(--green-600); color: white;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }

        /* Shared msg styles (re-used from FileUploader) */
        .fu-msg {
          display: flex; align-items: center; gap: 8px;
          padding: 9px 14px; border-radius: var(--radius-sm);
          font-size: .86rem; font-weight: 500;
        }
        .fu-msg--ok  { background: var(--green-50); color: var(--green-700); border: 1px solid var(--green-200); }
        .fu-msg--err { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }

        /* ── Session context sidebar card ── */
        .wd-session-ctx-card {
          background: white; border-radius: var(--radius-md);
          border: 1.5px solid var(--green-300);
          box-shadow: 0 0 0 4px rgba(74,222,128,.08), var(--shadow-sm);
          overflow: hidden;
        }

        /* Header */
        .wd-session-ctx-head {
          display: flex; align-items: center; gap: 10px;
          padding: 14px 16px;
          background: var(--green-900);
          border-bottom: 1px solid rgba(255,255,255,.08);
        }
        .wd-session-ctx-icon {
          width: 30px; height: 30px; border-radius: 8px;
          background: rgba(255,255,255,.12); color: var(--green-300);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .wd-session-ctx-label {
          font-size: .68rem; text-transform: uppercase; letter-spacing: .07em;
          color: var(--green-400); font-weight: 600; line-height: 1;
          margin-bottom: 3px;
        }
        .wd-session-ctx-name {
          font-weight: 700; color: white; font-size: .9rem;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .wd-session-ctx-link {
          font-size: .75rem; color: var(--green-300); font-weight: 600;
          white-space: nowrap; flex-shrink: 0;
          text-decoration: underline; text-underline-offset: 3px;
          transition: color var(--transition);
        }
        .wd-session-ctx-link:hover { color: white; }

        /* Exercise rows */
        .wd-session-ctx-list {
          display: flex; flex-direction: column;
          max-height: 320px; overflow-y: auto;
          overscroll-behavior: contain;
        }
        .wd-session-ctx-list::-webkit-scrollbar { width: 4px; }
        .wd-session-ctx-list::-webkit-scrollbar-thumb { background: var(--green-200); border-radius: 2px; }

        .wd-session-ctx-row {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 14px; border-bottom: 1px solid var(--border);
          text-decoration: none; color: inherit; transition: all var(--transition);
        }
        .wd-session-ctx-row:last-child { border-bottom: none; }
        .wd-session-ctx-row:hover:not(.wd-session-ctx-row--active) {
          background: var(--green-50);
        }
        .wd-session-ctx-row--active {
          background: var(--green-50); cursor: default; pointer-events: none;
        }

        /* Number badge */
        .wd-session-ctx-num {
          width: 22px; height: 22px; border-radius: 50%; flex-shrink: 0;
          background: var(--stone); color: var(--mid);
          display: flex; align-items: center; justify-content: center;
          font-size: .68rem; font-weight: 700; font-family: var(--ff-mono);
          transition: all var(--transition);
        }
        .wd-session-ctx-num--active {
          background: var(--green-600); color: white;
        }

        /* Thumbnail */
        .wd-session-ctx-thumb {
          width: 36px; height: 36px; border-radius: 7px; flex-shrink: 0;
          background: var(--green-100); color: var(--green-300);
          display: flex; align-items: center; justify-content: center;
          overflow: hidden;
        }
        .wd-session-ctx-thumb img { width: 100%; height: 100%; object-fit: cover; }

        /* Info */
        .wd-session-ctx-info { flex: 1; min-width: 0; }
        .wd-session-ctx-wname {
          font-size: .84rem; font-weight: 600; color: var(--charcoal);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .wd-session-ctx-wmeta {
          font-size: .72rem; color: var(--muted); font-family: var(--ff-mono); margin-top: 1px;
        }

        /* "Now" badge */
        .wd-session-ctx-badge {
          font-size: .68rem; font-weight: 700; letter-spacing: .04em;
          background: var(--green-600); color: white;
          padding: 2px 7px; border-radius: 100px; flex-shrink: 0;
        }

        /* Prev / Next nav */
        .wd-session-ctx-nav {
          display: flex; align-items: center; justify-content: space-between;
          padding: 10px 14px; background: var(--stone);
          border-top: 1px solid var(--border);
        }
        .wd-session-ctx-nav-pos {
          font-size: .78rem; font-family: var(--ff-mono);
          color: var(--muted); font-weight: 600;
        }
        .wd-session-ctx-nav-btn {
          display: flex; align-items: center; gap: 4px;
        }
        @media (max-width: 960px) {
          .wd-body { grid-template-columns: 1fr; }
          .wd-sidebar { order: -1; flex-direction: row; flex-wrap: wrap; }
          .wd-related-list { display: grid; grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 580px) {
          .wd-chips { grid-template-columns: repeat(2, 1fr); }
          .wd-edit-grid { grid-template-columns: 1fr 1fr; }
          .wd-related-list { grid-template-columns: 1fr; }
          .wd-info-card { padding: 20px; }
        }
      `}</style>
    </div>
  );
}
