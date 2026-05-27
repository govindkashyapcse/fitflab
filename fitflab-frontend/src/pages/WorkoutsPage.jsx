import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, Flame, Repeat, Plus, Trash2, ChevronRight, ArrowRight } from 'lucide-react';
import { getWorkouts, createWorkout, deleteWorkout, createWorkoutLog } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { PageLayout, LoadingSpinner, EmptyState, Modal } from '../components/UI';
import FileUploader from '../components/FileUploader';
import { mediaUrl } from '../utils/mediaUrl';

export default function WorkoutsPage() {
  const { user } = useAuth();
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [logWorkout, setLogWorkout] = useState(null);
  const [logDate, setLogDate]   = useState(new Date().toISOString().split('T')[0]);
  const [logMsg, setLogMsg]     = useState('');

  const isCoach = user?.role === 'coach' || user?.role === 'admin';

  useEffect(() => {
    getWorkouts()
      .then(r => setWorkouts(r.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Delete this workout?')) return;
    await deleteWorkout(id);
    setWorkouts(w => w.filter(x => x._id !== id));
  };

  const handleLog = async () => {
    try {
      await createWorkoutLog({ workoutId: logWorkout._id, date: new Date(logDate).toISOString() });
      setLogMsg('✓ Workout logged!');
      setTimeout(() => { setLogWorkout(null); setLogMsg(''); }, 1500);
    } catch { setLogMsg('Failed to log workout.'); }
  };

  return (
    <PageLayout
      title="Workouts"
      subtitle="Browse all coach-curated exercises"
      action={isCoach && (
        <button className="btn btn--primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Add Workout
        </button>
      )}
    >
      {loading ? <LoadingSpinner /> : workouts.length === 0 ? (
        <EmptyState icon="" title="No workouts yet"
          desc="Coaches haven't added any workouts yet. Check back soon!" />
      ) : (
        <div className="workouts-grid">
          {workouts.map(w => (
            <Link key={w._id} to={`/workouts/${w._id}`} className="workout-card">
              {/* Thumbnail */}
              <div className="workout-card__thumb">
                {w.thumbnail
                  ? <img src={mediaUrl(w.thumbnail)} alt={w.name} />
                  : (
                    <div className="workout-card__thumb-placeholder">
                      <Dumbbell size={36} />
                    </div>
                  )
                }
                {w.videoUrl && (
                  <div className="workout-card__video-badge">▶ Video</div>
                )}
              </div>

              {/* Body */}
              <div className="workout-card__body">
                <div className="workout-card__top">
                  <h3 className="workout-card__name">{w.name}</h3>
                  <ChevronRight size={16} className="workout-card__arrow" />
                </div>
                <p className="workout-card__by">by {w.createdBy?.name || 'Coach'}</p>

                <div className="workout-card__stats">
                  <span><Repeat size={13} /> {w.sets} × {w.reps} reps</span>
                  <span><Flame size={13} /> {w.caloriesBurn} kcal</span>
                </div>

                <div className="workout-card__footer">
                  {user?.role === 'athlete' && (
                    <button
                      className="btn btn--primary btn--sm"
                      onClick={e => {
                        e.preventDefault();
                        e.stopPropagation();
                        setLogWorkout(w);
                        setLogMsg('');
                      }}
                    >
                      Log
                    </button>
                  )}
                  <span className="workout-card__detail-hint">
                    View details <ArrowRight size={12} />
                  </span>
                  {isCoach && (
                    <button
                      className="btn btn--ghost btn--sm workout-card__del"
                      onClick={e => handleDelete(e, w._id)}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Log modal */}
      <Modal open={!!logWorkout} onClose={() => setLogWorkout(null)} title={`Log: ${logWorkout?.name}`}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{
            background: 'var(--green-50)', border: '1.5px solid var(--green-200)',
            borderRadius: 'var(--radius-md)', padding: '12px 16px',
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: 'var(--green-600)', color: 'white',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
            }}>
              <Dumbbell size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 700 }}>{logWorkout?.name}</div>
              <div style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
                {logWorkout?.sets} sets · {logWorkout?.reps} reps · {logWorkout?.caloriesBurn} kcal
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
            <div style={{
              color: logMsg.startsWith('✓') ? 'var(--green-700)' : '#dc2626',
              fontWeight: 600, fontSize: '.9rem',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              {logMsg}
            </div>
          )}
          <button className="btn btn--primary" style={{ justifyContent: 'center' }} onClick={handleLog}>
            Confirm Log
          </button>
        </div>
      </Modal>

      {/* Create modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add New Workout">
        <CreateWorkoutForm
          onCreated={w => { setWorkouts(wks => [w, ...wks]); setShowCreate(false); }}
        />
      </Modal>

      <style>{`
        .workouts-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
          gap: 20px;
        }

        /* Card — is a <Link> so it's an anchor */
        .workout-card {
          display: flex; flex-direction: column;
          background: white; border-radius: var(--radius-lg); overflow: hidden;
          border: 1.5px solid var(--border); transition: all var(--transition);
          animation: fadeUp .4s ease; text-decoration: none; color: inherit;
        }
        .workout-card:hover {
          box-shadow: var(--shadow-lg); transform: translateY(-4px);
          border-color: var(--green-300);
        }
        .workout-card:hover .workout-card__arrow { transform: translateX(3px); color: var(--green-600); }

        /* Thumb */
        .workout-card__thumb {
          height: 220px; background: white; overflow: hidden;
          position: relative; flex-shrink: 0;
        }
        .workout-card__thumb img { width: 100%; height: 100%; object-fit: contain; transition: transform .4s ease; }
        .workout-card:hover .workout-card__thumb img { transform: scale(1.04); }
        .workout-card__thumb-placeholder {
          width: 100%; height: 100%; display: flex; align-items: center;
          justify-content: center; color: var(--green-200);
        }
        .workout-card__video-badge {
          position: absolute; bottom: 10px; left: 10px;
          background: rgba(0,0,0,.6); color: white;
          padding: 3px 10px; border-radius: 100px;
          font-size: .72rem; font-weight: 600; letter-spacing: .03em;
        }

        /* Body */
        .workout-card__body { padding: 18px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
        .workout-card__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
        .workout-card__name { font-family: var(--ff-display); font-size: 1.1rem; font-weight: 700; line-height: 1.2; }
        .workout-card__arrow { color: var(--muted); transition: all var(--transition); flex-shrink: 0; margin-top: 3px; }
        .workout-card__by { font-size: .8rem; color: var(--muted); }
        .workout-card__stats {
          display: flex; gap: 16px; margin: 6px 0 4px;
          font-size: .83rem; color: var(--mid); font-family: var(--ff-mono);
        }
        .workout-card__stats span { display: flex; align-items: center; gap: 4px; }
        .workout-card__footer {
          display: flex; align-items: center; gap: 8px; margin-top: 8px;
          flex-wrap: wrap;
        }
        .workout-card__detail-hint {
          display: flex; align-items: center; gap: 4px;
          font-size: .78rem; color: var(--green-600); font-weight: 500;
          margin-left: auto;
        }
        .workout-card__del { color: var(--muted) !important; border-color: var(--border) !important; }
        .workout-card__del:hover { color: #dc2626 !important; border-color: #fecaca !important; background: #fef2f2 !important; }

        /* Field styles for log modal */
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

        @media (max-width: 600px) {
          .workouts-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </PageLayout>
  );
}

/* ── Create form with FileUploader ── */
function CreateWorkoutForm({ onCreated }) {
  const [form, setForm]   = useState({ name: '', reps: '', sets: '', caloriesBurn: '' });
  const [thumb, setThumb] = useState('');
  const [video, setVideo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');
  const [step, setStep]     = useState(1); // 1 = details, 2 = media
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const body = {
        name: form.name,
        reps: +form.reps,
        sets: +form.sets,
        caloriesBurn: +form.caloriesBurn,
        ...(thumb && { thumbnail: thumb }),
        ...(video && { videoUrl: video }),
      };
      const res = await createWorkout(body);
      onCreated(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create');
      setStep(1);
    } finally { setLoading(false); }
  };

  return (
    <div>
      {/* Step indicator */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {['Details', 'Media'].map((label, i) => (
          <button
            key={i} type="button"
            onClick={() => { if (i === 0 || (form.name && form.reps && form.sets && form.caloriesBurn)) setStep(i + 1); }}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 16px', borderRadius: 100,
              border: `1.5px solid ${step === i + 1 ? 'var(--green-400)' : 'var(--border)'}`,
              background: step === i + 1 ? 'var(--green-50)' : 'white',
              color: step === i + 1 ? 'var(--green-700)' : 'var(--muted)',
              fontSize: '.84rem', fontWeight: 600, cursor: 'pointer',
              transition: 'all var(--transition)',
            }}
          >
            <span style={{
              width: 20, height: 20, borderRadius: '50%', display: 'flex',
              alignItems: 'center', justifyContent: 'center', fontSize: '.72rem',
              background: step === i + 1 ? 'var(--green-500)' : 'var(--stone)',
              color: step === i + 1 ? 'white' : 'var(--muted)',
            }}>{i + 1}</span>
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626',
          padding: '10px 14px', borderRadius: 'var(--radius-sm)',
          fontSize: '.88rem', marginBottom: 16,
        }}>
          {error}
        </div>
      )}

      {step === 1 && (
        <form id="wo-details" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label className="field__label">Workout Name</label>
            <input className="field__input" placeholder="e.g. Barbell Squat" required
              value={form.name} onChange={set('name')} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            {[['sets','Sets','3'],['reps','Reps','12'],['caloriesBurn','Kcal Burned','60']].map(([k, l, ph]) => (
              <div key={k} className="field">
                <label className="field__label">{l}</label>
                <input className="field__input" type="number" min="1" placeholder={ph} required
                  value={form[k]} onChange={set(k)} />
              </div>
            ))}
          </div>

          {/* Preview of totals */}
          {form.sets && form.reps && form.caloriesBurn && (
            <div style={{
              background: 'var(--green-50)', border: '1px solid var(--green-200)',
              borderRadius: 'var(--radius-md)', padding: '12px 16px',
              display: 'flex', gap: 20, flexWrap: 'wrap',
            }}>
              {[
                ['Total reps', form.sets * form.reps],
                ['Total kcal', form.caloriesBurn],
              ].map(([l, v]) => (
                <div key={l}>
                  <div style={{ fontFamily: 'var(--ff-mono)', fontSize: '1.2rem', fontWeight: 700, color: 'var(--green-700)' }}>{v}</div>
                  <div style={{ fontSize: '.75rem', color: 'var(--muted)' }}>{l}</div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn--primary"
              disabled={!form.name || !form.reps || !form.sets || !form.caloriesBurn}
              onClick={() => setStep(2)}>
              Next: Add Media →
            </button>
          </div>
        </form>
      )}

      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxHeight: '80vh', overflow: 'auto' }}>
          <FileUploader
            folder="workout_thumbnail"
            accept="image/*"
            label="Thumbnail Image"
            onUploaded={key => setThumb(key)}
            maxMB={10}
          />
          <FileUploader
            folder="workout_video"
            accept="video/*"
            label="Demo Video (optional)"
            onUploaded={key => setVideo(key)}
            maxMB={200}
          />

          <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', marginTop: 4 }}>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setStep(1)}>
              ← Back
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={submit}
              disabled={loading}
            >
              {loading ? 'Creating…' : '✓ Create Workout'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
