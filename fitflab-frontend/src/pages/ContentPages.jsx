import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, Apple, Flame, Search, Plus, Trash2, BookOpen, ChevronRight, Target } from 'lucide-react';
import { getSessions, createSession, deleteSession,
         getFoods, createFood, deleteFood, getNutritionGoal, setNutritionGoal, createFoodLog,
         getAwareness, createAwareness, deleteAwareness } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { PageLayout, LoadingSpinner, EmptyState, Modal } from '../components/UI';
import { mediaUrl } from '../utils/mediaUrl';
import { useRequireAuth } from '../hooks/useRequireAuth';
import ImageUploader from '../components/ImageUploader';

/* ─── SESSIONS ─── */
export function SessionsPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const isCoach = user?.role === 'coach' || user?.role === 'admin';

  useEffect(() => {
    getSessions().then(r => setSessions(r.data.data || [])).finally(() => setLoading(false));
  }, []);

  const handleDelete = async id => {
    if (!confirm('Delete this session?')) return;
    await deleteSession(id);
    setSessions(s => s.filter(x => x._id !== id));
  };

  const intensityColor = { low: '#86efac', medium: '#fde68a', high: '#fca5a5' };

  return (
    <PageLayout title="Workout Sessions" subtitle="Multi-exercise programs by our coaches"
      action={isCoach && (
        <button className="btn btn--primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> New Session
        </button>
      )}>
      {loading ? <LoadingSpinner /> : sessions.length === 0 ? (
        <EmptyState icon="📋" title="No sessions yet" desc="Coaches haven't created any sessions yet." />
      ) : (
        <div className="sessions-grid">
          {sessions.map(s => (
            <Link key={s._id} to={`/sessions/${s._id}`} className="session-card">
              <div className="session-card__thumb">
                {s.thumbnail
                  ? <img src={mediaUrl(s.thumbnail)} alt={s.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--green-300)' }}><Dumbbell size={36} /></div>
                }
                <span className="session-card__intensity"
                  style={{ background: intensityColor[s.intensity] || '#e2e8e4' }}>
                  {s.intensity}
                </span>
              </div>
              <div className="session-card__body">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                  <h3 className="session-card__name">{s.name}</h3>
                  <ChevronRight size={16} style={{ color: 'var(--muted)', flexShrink: 0, marginTop: 3, transition: 'all var(--transition)' }} className="session-card__arrow" />
                </div>
                <p style={{ fontSize: '.84rem', color: 'var(--muted)', marginBottom: 12 }}>
                  {s.workouts?.length || 0} exercise{s.workouts?.length !== 1 ? 's' : ''}
                  {s.workouts?.length > 0 && (
                    <span style={{ color: 'var(--green-700)', fontWeight: 600, marginLeft: 6 }}>
                      · {s.workouts.reduce((a, w) => a + (w.caloriesBurn || 0), 0)} kcal
                    </span>
                  )}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{
                    fontSize: '.78rem', color: 'var(--green-700)', fontWeight: 600,
                    display: 'flex', alignItems: 'center', gap: 4,
                  }}>
                    View session →
                  </span>
                  {isCoach && (
                    <button
                      className="btn btn--ghost btn--sm"
                      style={{ color: '#dc2626', borderColor: '#fecaca' }}
                      onClick={e => { e.preventDefault(); e.stopPropagation(); handleDelete(s._id); }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Session">
        <CreateSessionForm onCreated={s => { setSessions(ss => [s, ...ss]); setShowCreate(false); }} />
      </Modal>

      <style>{`
        .sessions-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px;
        }
        .session-card {
          background: white; border-radius: var(--radius-md); overflow: hidden;
          border: 1.5px solid var(--border); transition: all var(--transition);
          text-decoration: none; color: inherit; display: flex; flex-direction: column;
        }
        .session-card:hover {  transform: translateY(-3px); border-color: var(--green-200); }
        .session-card:hover .session-card__arrow { transform: translateX(3px); color: var(--green-600) !important; }
        .session-card:hover .session-card__thumb img { transform: scale(1.04); }
        .session-card__thumb {
          height: 220px; background: var(--green-50); position: relative; overflow: hidden;
        }
        .session-card__thumb img { width: 100%; height: 100%; object-fit: contain; transition: transform .4s ease; }
        .session-card__intensity {
          position: absolute; top: 10px; right: 10px;
          padding: 3px 10px; border-radius: 100px;
          font-size: .72rem; font-weight: 600; text-transform: capitalize;
        }
        .session-card__body { padding: 18px; flex: 1; display: flex; flex-direction: column; }
        .session-card__name { font-family: var(--ff-display); font-size: 1.15rem; font-weight: 700; line-height: 1.2; }
      `}</style>
    </PageLayout>
  );
}

function CreateSessionForm({ onCreated }) {
  const [thumb, setThumb] = useState('');
  const [form, setForm] = useState({ name: '', intensity: 'medium' });
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await createSession({
        name: form.name,
        intensity: form.intensity,
        workouts: [],
        ...(thumb && { thumbnail: thumb }),
      });
    }catch(err){
      console.log(err);
    } finally { setLoading(false); }
  };
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="field">
        <label className="field__label">Session Name</label>
        <input className="field__input" placeholder="Morning Blast" required value={form.name} onChange={set('name')} />
      </div>
      <div className="field">
        <label className="field__label">Intensity</label>
        <select className="field__input" value={form.intensity} onChange={set('intensity')}>
          {['low','medium','high'].map(i => <option key={i} value={i}>{i.charAt(0).toUpperCase()+i.slice(1)}</option>)}
        </select>
      </div>
      <div className='field'>
        <ImageUploader
          folder="session_thumbnail"
          label="Session Thumbnail"
          hint="Recommended: 800 × 500px · JPG or PNG"
          aspectHint="16:9"
          onUploaded={key => setThumb(key)}
          maxMB={8}
        />
      </div>
      <button type="submit" className="btn btn--primary" style={{ justifyContent: 'center' }} disabled={loading}>
        {loading ? 'Creating...' : 'Create Session'}
      </button>
    </form>
  );
}

/* ─── NUTRITION ─── */
export function NutritionPage() {
  const { user } = useAuth();
  const [foods, setFoods]     = useState([]);
  const [query, setQuery]     = useState('');
  const [loading, setLoading] = useState(true);
  const [goal, setGoal]       = useState(null);
  const [showGoal, setShowGoal] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [logFood, setLogFood] = useState(null);
  const [logQty, setLogQty]   = useState(1);
  const [logMsg, setLogMsg]   = useState('');
  const isCoach = user?.role === 'coach' || user?.role === 'admin';
  const guard  = useRequireAuth();

  useEffect(() => {
    getFoods().then(r => setFoods(r.data.data || [])).finally(() => setLoading(false));
    if (user?.role === 'athlete') {
      getNutritionGoal().then(r => setGoal(r.data.data)).catch(() => {});
    }
  }, []);

  const handleSearch = async () => {
    setLoading(true);
    getFoods(query).then(r => setFoods(r.data.data || [])).finally(() => setLoading(false));
  };

  const handleLog = async () => {
    try {
      await createFoodLog({ foodId: logFood._id, quantity: logQty, date: new Date().toISOString() });
      setLogMsg('✓ Logged!');
      setTimeout(() => { setLogFood(null); setLogMsg(''); }, 1500);
    } catch { setLogMsg('Failed to log.'); }
  };

  const filtered = foods.filter(f => f.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <PageLayout title="Nutrition" subtitle="Track your food and hit your macro goals"
      action={
        <div style={{ display: 'flex', gap: 8 }}>
          {user?.role === 'athlete' && (
            <button className="btn btn--outline btn--sm" onClick={guard(() => setShowGoal(true))}>
              <Target /> Set Goal
            </button>
          )}
          {isCoach && (
            <button className="btn btn--primary" onClick={() => setShowCreate(true)}>
              <Plus size={16} /> Add Food
            </button>
          )}
        </div>
      }>

      {/* Goal banner */}
      {goal && (
        <div className="goal-banner">
          <div className="goal-icon">
            <Apple size={20} />
          </div>

          <div className="goal-content">
            <span className="goal-title">Daily Goal</span>

            <div className="goal-stats">
              <span className="calories">{goal.caloriesTarget} kcal</span>

              <div className="macros">
                <span className="macro protein">P: {goal.nutrientsTarget?.protein}g</span>
                <span className="macro carbs">C: {goal.nutrientsTarget?.carbs}g</span>
                <span className="macro fats">F: {goal.nutrientsTarget?.fats}g</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="search-bar">
        <Search size={18} style={{ color: 'var(--muted)' }} />
        <input placeholder="Search foods…" value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()} />
        <button className="btn btn--primary btn--sm" onClick={handleSearch}>Search</button>
      </div>

      {loading ? <LoadingSpinner /> : filtered.length === 0 ? (
        <EmptyState icon="🥗" title="No foods found" desc="Try a different search term." />
      ) : (
        <div className="foods-grid">
          {filtered.map(f => (
            <div key={f._id} className="food-card">
              <div className="food-card__thumb">
                {f.thumbnail
                  ? <img src={mediaUrl(f.thumbnail)} alt={f.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '2rem' }}>🥗</div>
                }
              </div>
              <div className="food-card__body">
                <h3 className="food-card__name">{f.name}</h3>
                <div className="food-card__kcal"><Flame size={13} /> {f.calories} kcal / {f.servingSize}g</div>
                <div className="food-card__macros">
                  <span title="Protein">P: {f.nutrients?.protein}g</span>
                  <span title="Carbs">C: {f.nutrients?.carbs}g</span>
                  <span title="Fats">F: {f.nutrients?.fats}g</span>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  {user?.role === 'athlete' && (
                    <button className="btn btn--primary btn--sm" onClick={() => { setLogFood(f); setLogQty(1); setLogMsg(''); }}>
                      Log
                    </button>
                  )}
                  {isCoach && (
                    <button className="btn btn--ghost btn--sm" style={{ color: '#dc2626', borderColor: '#fecaca' }}
                      onClick={async () => { if(confirm('Delete?')) { await deleteFood(f._id); setFoods(fs => fs.filter(x => x._id !== f._id)); } }}>
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!logFood} onClose={() => setLogFood(null)} title={`Log: ${logFood?.name}`}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label className="field__label">Quantity (servings of {logFood?.servingSize}g)</label>
            <input className="field__input" type="number" min={0.5} step={0.5} value={logQty}
              onChange={e => setLogQty(+e.target.value)} />
          </div>
          <div style={{ background: 'var(--green-50)', padding: 12, borderRadius: 'var(--radius-sm)', fontSize: '.88rem', color: 'var(--green-800)' }}>
            Total: <strong>{Math.round((logFood?.calories || 0) * logQty)} kcal</strong>
          </div>
          {logMsg && <div style={{ color: logMsg.startsWith('✓') ? 'var(--green-700)' : '#dc2626', fontWeight: 600 }}>{logMsg}</div>}
          <button className="btn btn--primary" style={{ justifyContent: 'center' }} onClick={handleLog}>Confirm Log</button>
        </div>
      </Modal>

      <Modal open={showGoal} onClose={() => setShowGoal(false)} title="Set Nutrition Goal">
        <SetGoalForm current={goal} onSaved={g => { setGoal(g); setShowGoal(false); }} />
      </Modal>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Food">
        <CreateFoodForm onCreated={f => { setFoods(fs => [f, ...fs]); setShowCreate(false); }} />
      </Modal>

      <style>{`
        .goal-banner {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 16px 20px;
          border-radius: 14px;
          background: white;
          border: 1px solid #b6f0d5;
          transition: all 0.25s ease;
          margin-bottom: 24px;
        }

        .goal-banner:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 22px rgba(0, 128, 96, 0.12);
        }

        .goal-icon {
          display: flex;
          align-items: center;
          justify-content: center;

          background: #d1fae5;
          color: #059669;

          padding: 10px;
          border-radius: 10px;
        }

        .goal-content {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .goal-title {
          font-size: 0.8rem;
          font-weight: 600;
          color: #047857;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .goal-stats {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
        }

        .calories {
          font-size: 1rem;
          font-weight: 700;
          color: #065f46;
        }

        .macros {
          display: flex;
          gap: 8px;
        }

        .macro {
          font-size: 0.75rem;
          padding: 4px 8px;
          border-radius: 999px;
          font-weight: 600;
        }

        .protein {
          background: #dbeafe;
          color: #1d4ed8;
        }

        .carbs {
          background: #fef3c7;
          color: #b45309;
        }

        .fats {
          background: #fee2e2;
          color: #b91c1c;
        }
        .search-bar {
          display: flex; align-items: center; gap: 10px;
          background: white; border: 1.5px solid var(--border);
          padding: 8px 14px; border-radius: var(--radius-md);
          margin-bottom: 32px; box-shadow: var(--shadow-sm);
        }
        .search-bar input { flex: 1; border: none; outline: none; font-size: .95rem; color: var(--charcoal); background: transparent; }
        .foods-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 18px;
        }
        .food-card {
          background: white; border-radius: var(--radius-lg); overflow: hidden;
          border: 1.5px solid var(--border); transition: all var(--transition);
        }
        .food-card:hover { box-shadow: var(--shadow-lg); transform: translateY(-2px); }
        .food-card__thumb { height: 140px; background: var(--green-50); overflow: hidden; }
        .food-card__body { padding: 14px; }
        .food-card__name { font-weight: 700; margin-bottom: 4px; font-size: .98rem; }
        .food-card__kcal { display: flex; align-items: center; gap: 4px; font-size: .82rem; color: var(--muted); font-family: var(--ff-mono); margin-bottom: 8px; }
        .food-card__macros { display: flex; gap: 10px; font-size: .78rem; color: var(--mid); font-family: var(--ff-mono); }
        .food-card__macros span { background: var(--stone); padding: 2px 7px; border-radius: 4px; }
        .field { display: flex; flex-direction: column; gap: 6px; }
        .field__label { font-size: .84rem; font-weight: 600; color: var(--mid); }
        .field__input {
          padding: 10px 13px; border: 1.5px solid var(--border); border-radius: var(--radius-sm);
          font-size: .93rem; color: var(--charcoal);
        }
        .field__input:focus { outline: none; border-color: var(--green-400); box-shadow: 0 0 0 3px rgba(74,222,128,.15); }
      `}</style>
    </PageLayout>
  );
}

function SetGoalForm({ current, onSaved }) {
  const [form, setForm] = useState({
    caloriesTarget: current?.caloriesTarget || 2000,
    protein: current?.nutrientsTarget?.protein || 150,
    carbs: current?.nutrientsTarget?.carbs || 250,
    fats: current?.nutrientsTarget?.fats || 70,
  });
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: +e.target.value }));
  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await setNutritionGoal({
        caloriesTarget: form.caloriesTarget,
        nutrientsTarget: { protein: form.protein, carbs: form.carbs, fats: form.fats }
      });
      onSaved(res.data.data);
    } finally { setLoading(false); }
  };
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {[['caloriesTarget','Daily Calories (kcal)'],['protein','Protein (g)'],['carbs','Carbs (g)'],['fats','Fats (g)']].map(([k,l]) => (
        <div key={k} className="field">
          <label className="field__label">{l}</label>
          <input className="field__input" type="number" value={form[k]} onChange={set(k)} required />
        </div>
      ))}
      <button type="submit" className="btn btn--primary" style={{ justifyContent: 'center' }} disabled={loading}>
        {loading ? 'Saving...' : 'Save Goal'}
      </button>
    </form>
  );
}

function CreateFoodForm({ onCreated }) {
  const [form, setForm] = useState({ name:'', servingSize:100, calories:0, protein:0, carbs:0, fats:0 });
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: k === 'name' ? e.target.value : +e.target.value }));
  const [thumb, setThumb] = useState('');
  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await createFood({
        name: form.name,
        servingSize: form.servingSize,
        calories: form.calories,
        nutrients: { protein: form.protein, carbs: form.carbs, fats: form.fats },
        ...(thumb && { thumbnail: thumb }),
      });
      onCreated(res.data.data);
    } finally { setLoading(false); }
  };
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: "auto", maxHeight: "80vh" }}>
      {[['name','Food Name','text','Grilled Chicken Breast'],
        ['servingSize','Serving Size (g)','number','100'],
        ['calories','Calories (kcal)','number','165'],
        ['protein','Protein (g)','number','31'],
        ['carbs','Carbs (g)','number','0'],
        ['fats','Fats (g)','number','3.6']].map(([k,l,t,ph]) => (
        <div key={k} className="field">
          <label className="field__label">{l}</label>
          <input className="field__input" type={t} placeholder={ph} required value={form[k]} onChange={set(k)} min={t==='number'?0:undefined} step={t==='number'?0.1:undefined} />
        </div>
      ))}
      <div className="field">
        <ImageUploader
          folder="food_thumbnail"
          label="Food Photo"
          hint="Square photo works best · JPG, PNG or WebP"
          aspectHint="1:1"
          onUploaded={key => setThumb(key)}
          maxMB={5}
        />
      </div>
      <button type="submit" className="btn btn--primary" style={{ justifyContent: 'center' }} disabled={loading}>
        {loading ? 'Adding...' : 'Add Food'}
      </button>
    </form>
  );
}

/* ─── AWARENESS ─── */
export function AwarenessPage() {
  const { user } = useAuth();
  const [posts, setPosts]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const isCoach = user?.role === 'coach' || user?.role === 'admin';

  useEffect(() => {
    getAwareness().then(r => setPosts(r.data.data || [])).finally(() => setLoading(false));
  }, []);

  const handleDelete = async id => {
    if (!confirm('Delete this post?')) return;
    await deleteAwareness(id);
    setPosts(p => p.filter(x => x._id !== id));
  };

  return (
    <PageLayout title="Awareness" subtitle="Expert wellness tips from our coaching team"
      action={isCoach && (
        <button className="btn btn--primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> New Post
        </button>
      )}>
      {loading ? <LoadingSpinner /> : posts.length === 0 ? (
        <EmptyState icon="📖" title="No posts yet" desc="Coaches haven't published any wellness posts yet." />
      ) : (
        <div className="posts-grid">
          {posts.map(p => (
            // <div key={p._id} className="post-card">
            //   <div className="post-card__thumb">
            //     {p.thumbnail
            //       ? <img src={mediaUrl(p.thumbnail)} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            //       : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--green-300)' }}><BookOpen size={36} /></div>
            //     }
            //   </div>
            //   <div className="post-card__body">
            //     <h3 className="post-card__title">{p.title || p.name || 'Untitled'}</h3>
            //     <p className="post-card__author">by {p.createdBy?.name || 'Coach'}</p>
            //     {p.content && <p className="post-card__excerpt">{p.content?.slice(0, 120)}…</p>}
            //     {isCoach && (
            //       <button className="btn btn--ghost btn--sm" style={{ color: '#dc2626', borderColor: '#fecaca', marginTop: 12 }}
            //         onClick={() => handleDelete(p._id)}>
            //         <Trash2 size={14} /> Delete
            //       </button>
            //     )}
            //   </div>
            // </div>
            <Link key={p._id} to={`/awareness/${p._id}`} className="post-card">
              <div className="post-card__thumb">
                 {p.thumbnail
                  ? <img src={mediaUrl(p.thumbnail)} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--green-300)' }}><BookOpen size={36} /></div>
                }
              </div>
              <div className="post-card__body">
                <h3 className="post-card__title">{p.title || p.name || 'Untitled'}</h3>
                <p className="post-card__author">by {p.createdBy?.name || 'Coach'}</p>
                {p.content && <p className="post-card__excerpt">{p.content?.slice(0, 120)}…</p>}
            {isCoach && (
              <button
                className="btn btn--ghost btn--sm"
                style={{ color: '#dc2626', borderColor: '#fecaca', marginTop: 12 }}
                onClick={e => { e.preventDefault(); e.stopPropagation(); handleDelete(p._id); }}
              >
                <Trash2 size={14} /> Delete
              </button>
            )}
            </div>
          </Link>
          ))}
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Awareness Post">
        <CreatePostForm onCreated={p => { setPosts(ps => [p, ...ps]); setShowCreate(false); }} />
      </Modal>

      <style>{`
        .posts-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px;
        }
        .post-card {
          background: white; border-radius: var(--radius-lg); overflow: hidden;
          border: 1.5px solid var(--border); transition: all var(--transition);
        }
        .post-card:hover { box-shadow: var(--shadow-lg); transform: translateY(-3px); }
        .post-card__thumb { height: 180px; background: var(--green-50); }
        .post-card__body { padding: 18px; }
        .post-card__title { font-family: var(--ff-display); font-size: 1.15rem; font-weight: 700; margin-bottom: 4px; }
        .post-card__author { font-size: .8rem; color: var(--muted); margin-bottom: 10px; }
        .post-card__excerpt { font-size: .88rem; color: var(--mid); line-height: 1.6; }
      `}</style>
    </PageLayout>
  );
}

function CreatePostForm({ onCreated }) {
  const [form, setForm] = useState({ name: '', content: '' });
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try { const res = await createAwareness(form); onCreated(res.data.data); }
    finally { setLoading(false); }
  };
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="field">
        <label className="field__label">Post Title</label>
        <input className="field__input" placeholder="5 Recovery Tips for Athletes" required value={form.name} onChange={set('name')} />
      </div>
      <div className="field">
        <label className="field__label">Content</label>
        <textarea className="field__input" placeholder="Write your wellness post…" rows={5} required
          value={form.content} onChange={set('content')} style={{ resize: 'vertical' }} />
      </div>
      <button type="submit" className="btn btn--primary" style={{ justifyContent: 'center' }} disabled={loading}>
        {loading ? 'Publishing...' : 'Publish Post'}
      </button>
    </form>
  );
}
