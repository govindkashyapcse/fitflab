import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getProfile, updateProfile, updateMe, changePassword,
         getCoaches, approveCoach, revokeCoach, getUsers, deleteUser,
         getWorkoutLogs, getFoodLogs } from '../api/api';
import { PageLayout, LoadingSpinner, Badge } from '../components/UI';
import { User, Lock, Flame, Apple, Dumbbell, CheckCircle, XCircle, Trash2, Users, Shield } from 'lucide-react';

/* ─── PROFILE PAGE ─── */
export function ProfilePage() {
  const { user, logout } = useAuth();
  const [profile, setProfile]   = useState(null);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState('profile');
  const [pwForm, setPwForm]     = useState({ currentPassword: '', newPassword: '' });
  const [meForm, setMeForm]     = useState({ name: '', gender: '' });
  const [atForm, setAtForm]     = useState({ weight: '', height: '' });
  const [msg, setMsg]           = useState('');

  useEffect(() => {
    (user?.role === 'athlete' ? getProfile() : Promise.resolve({ data: { data: {} } }))
      .then(r => {
        setProfile(r.data.data);
        setMeForm({ name: user.name || '', gender: r.data.data?.gender || 'male' });
        setAtForm({ weight: r.data.data?.weight || '', height: r.data.data?.height || '' });
      })
      .finally(() => setLoading(false));
  }, []);

  const showMsg = m => { setMsg(m); setTimeout(() => setMsg(''), 3000); };

  const handleMe = async e => {
    e.preventDefault();
    try { await updateMe(meForm); showMsg('✓ Profile updated!'); }
    catch { showMsg('Failed to update.'); }
  };

  const handleAt = async e => {
    e.preventDefault();
    try { await updateProfile({ weight: +atForm.weight, height: +atForm.height, dob: profile?.dob || '' }); showMsg('✓ Stats updated!'); }
    catch { showMsg('Failed to update.'); }
  };

  const handlePw = async e => {
    e.preventDefault();
    try { await changePassword(pwForm); setPwForm({ currentPassword: '', newPassword: '' }); showMsg('✓ Password changed!'); }
    catch (err) { showMsg(err.response?.data?.message || 'Failed.'); }
  };

  if (loading) return <div style={{ paddingTop: 100 }}><LoadingSpinner /></div>;

  return (
    <PageLayout title="My Profile" subtitle={`Logged in as ${user?.role}`}>
      <div className="profile-layout">
        {/* Sidebar */}
        <div className="profile-sidebar">
          <div className="profile-avatar">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="profile-name">{user?.name}</div>
          <div className="profile-email">{user?.email}</div>
          <Badge color={user?.role === 'admin' ? 'gray' : user?.role === 'coach' ? 'yellow' : 'green'}>
            {user?.role}
          </Badge>
          {user?.role === 'athlete' && profile && (
            <div className="profile-stats">
              <div className="profile-stat">
                <div className="profile-stat__val">{profile.weight || '—'}</div>
                <div className="profile-stat__key">kg</div>
              </div>
              <div className="profile-stat">
                <div className="profile-stat__val">{profile.height || '—'}</div>
                <div className="profile-stat__key">cm</div>
              </div>
            </div>
          )}
          <button className="btn btn--ghost" style={{ width: '100%', justifyContent: 'center', marginTop: 8, color: '#dc2626', borderColor: '#fecaca' }}
            onClick={logout}>Sign out</button>
        </div>

        {/* Content */}
        <div className="profile-content">
          <div className="profile-tabs">
            {[['profile', <User size={15} />, 'Profile'], ['password', <Lock size={15} />, 'Password']].map(([t, icon, label]) => (
              <button key={t} className={`profile-tab${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>
                {icon} {label}
              </button>
            ))}
          </div>

          {msg && <div className="profile-msg" style={{ color: msg.startsWith('✓') ? 'var(--green-700)' : '#dc2626' }}>{msg}</div>}

          {tab === 'profile' && (
            <div className="profile-forms">
              <form onSubmit={handleMe} className="pform">
                <h3 className="pform__title">Personal Info</h3>
                <div className="field">
                  <label className="field__label">Display Name</label>
                  <input className="field__input" value={meForm.name} onChange={e => setMeForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="field">
                  <label className="field__label">Gender</label>
                  <select className="field__input" value={meForm.gender} onChange={e => setMeForm(f => ({ ...f, gender: e.target.value }))}>
                    {['male','female','other'].map(g => <option key={g} value={g}>{g.charAt(0).toUpperCase()+g.slice(1)}</option>)}
                  </select>
                </div>
                <button type="submit" className="btn btn--primary btn--sm">Save Changes</button>
              </form>

              {user?.role === 'athlete' && (
                <form onSubmit={handleAt} className="pform">
                  <h3 className="pform__title">Body Stats</h3>
                  <div className="fields-row">
                    <div className="field">
                      <label className="field__label">Weight (kg)</label>
                      <input className="field__input" type="number" value={atForm.weight} onChange={e => setAtForm(f => ({ ...f, weight: e.target.value }))} />
                    </div>
                    <div className="field">
                      <label className="field__label">Height (cm)</label>
                      <input className="field__input" type="number" value={atForm.height} onChange={e => setAtForm(f => ({ ...f, height: e.target.value }))} />
                    </div>
                  </div>
                  <button type="submit" className="btn btn--primary btn--sm">Update Stats</button>
                </form>
              )}
            </div>
          )}

          {tab === 'password' && (
            <form onSubmit={handlePw} className="pform">
              <h3 className="pform__title">Change Password</h3>
              <div className="field">
                <label className="field__label">Current Password</label>
                <input className="field__input" type="password" placeholder="••••••••" required
                  value={pwForm.currentPassword} onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))} />
              </div>
              <div className="field">
                <label className="field__label">New Password</label>
                <input className="field__input" type="password" placeholder="••••••••" required
                  value={pwForm.newPassword} onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))} />
              </div>
              <button type="submit" className="btn btn--primary btn--sm">Change Password</button>
            </form>
          )}
        </div>
      </div>

      <style>{`
        .profile-layout { display: grid; grid-template-columns: 260px 1fr; gap: 32px; align-items: flex-start; }
        .profile-sidebar {
          background: white; border-radius: var(--radius-xl); padding: 32px 24px;
          border: 1.5px solid var(--border); display: flex; flex-direction: column;
          align-items: center; gap: 10px; text-align: center;
        }
        .profile-avatar {
          width: 80px; height: 80px; border-radius: 50%;
          background: var(--green-600); color: white;
          font-size: 2rem; font-weight: 700; display: flex; align-items: center; justify-content: center;
          margin-bottom: 4px;
        }
        .profile-name { font-family: var(--ff-display); font-size: 1.2rem; font-weight: 700; }
        .profile-email { font-size: .84rem; color: var(--muted); }
        .profile-stats { display: flex; gap: 24px; margin: 12px 0; }
        .profile-stat__val { font-family: var(--ff-mono); font-size: 1.4rem; font-weight: 700; color: var(--green-700); }
        .profile-stat__key { font-size: .78rem; color: var(--muted); }
        .profile-content { display: flex; flex-direction: column; gap: 24px; }
        .profile-tabs { display: flex; gap: 4px; background: var(--stone); padding: 4px; border-radius: var(--radius-md); width: fit-content; }
        .profile-tab {
          display: flex; align-items: center; gap: 6px;
          padding: 8px 16px; border-radius: calc(var(--radius-md) - 4px);
          background: transparent; color: var(--mid); font-size: .88rem; font-weight: 500;
          transition: all var(--transition);
        }
        .profile-tab.active { background: white; color: var(--charcoal); box-shadow: var(--shadow-sm); }
        .profile-msg { padding: 10px 16px; border-radius: var(--radius-sm); background: var(--green-50); font-weight: 600; font-size: .9rem; }
        .profile-forms { display: flex; flex-direction: column; gap: 24px; }
        .pform {
          background: white; border-radius: var(--radius-lg); padding: 28px;
          border: 1.5px solid var(--border); display: flex; flex-direction: column; gap: 16px;
        }
        .pform__title { font-family: var(--ff-display); font-size: 1.1rem; font-weight: 700; }
        .field { display: flex; flex-direction: column; gap: 6px; }
        .field__label { font-size: .84rem; font-weight: 600; color: var(--mid); }
        .field__input {
          padding: 10px 13px; border: 1.5px solid var(--border); border-radius: var(--radius-sm);
          font-size: .93rem; color: var(--charcoal);
        }
        .field__input:focus { outline: none; border-color: var(--green-400); box-shadow: 0 0 0 3px rgba(74,222,128,.15); }
        .fields-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        @media (max-width: 768px) { .profile-layout { grid-template-columns: 1fr; } }
      `}</style>
    </PageLayout>
  );
}

/* ─── COACH / ADMIN DASHBOARD ─── */
export function DashboardPage() {
  const { user } = useAuth();

  if (user?.role === 'admin') return <AdminDashboard />;
  return <CoachDashboard />;
}

function CoachDashboard() {
  return (
    <PageLayout title="Coach Dashboard" subtitle="Manage your fitness content">
      <div className="dash-grid">
        {[
          { icon: <Dumbbell size={28} />, label: 'Create Workouts', desc: 'Add new exercises for athletes', link: '/workouts', color: '#dcfce7', tc: '#166534' },
          { icon: <Apple size={28} />,    label: 'Manage Nutrition', desc: 'Add foods and nutrition data', link: '/nutrition', color: '#fef9c3', tc: '#854d0e' },
          { icon: <Flame size={28} />,    label: 'Build Sessions', desc: 'Combine workouts into programs', link: '/sessions', color: '#fee2e2', tc: '#dc2626' },
        ].map((item, i) => (
          <a key={i} href={item.link} className="dash-card">
            <div className="dash-card__icon" style={{ background: item.color, color: item.tc }}>{item.icon}</div>
            <div>
              <div className="dash-card__label">{item.label}</div>
              <div className="dash-card__desc">{item.desc}</div>
            </div>
          </a>
        ))}
      </div>
      <style>{`
        .dash-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; }
        .dash-card {
          display: flex; align-items: center; gap: 18px;
          background: white; border-radius: var(--radius-lg); padding: 24px;
          border: 1.5px solid var(--border); transition: all var(--transition); cursor: pointer;
        }
        .dash-card:hover { box-shadow: var(--shadow-lg); transform: translateY(-2px); border-color: var(--green-200); }
        .dash-card__icon {
          width: 56px; height: 56px; border-radius: var(--radius-md);
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .dash-card__label { font-weight: 700; font-size: 1rem; margin-bottom: 4px; }
        .dash-card__desc { font-size: .84rem; color: var(--muted); }
      `}</style>
    </PageLayout>
  );
}

function AdminDashboard() {
  const [coaches, setCoaches] = useState([]);
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]         = useState('coaches');

  useEffect(() => {
    Promise.all([getCoaches(), getUsers()])
      .then(([c, u]) => { setCoaches(c.data.data.map(obj =>{return  {...obj, status: obj.isApproved? "approved": "pending"}}) || []); setUsers(u.data.data || []); })
      .finally(() => setLoading(false));
  }, []);

  const handleApprove = async id => {
    await approveCoach(id);
    setCoaches(cs => cs.map(c => c._id === id ? { ...c, status: 'approved' } : c));
  };
  const handleRevoke = async id => {
    await revokeCoach(id);
    setCoaches(cs => cs.map(c => c._id === id ? { ...c, status: 'pending' } : c));
  };
  const handleDeleteUser = async id => {
    if (!confirm('Delete this user?')) return;
    await deleteUser(id);
    setUsers(us => us.filter(u => u._id !== id));
  };

  return (
    <PageLayout title="Admin Dashboard" subtitle="Manage coaches and users">
      <div style={{ display: 'flex', gap: 4, background: 'var(--stone)', padding: 4, borderRadius: 'var(--radius-md)', width: 'fit-content', marginBottom: 32 }}>
        {[['coaches', <Shield size={15} />, `Coaches (${coaches.length})`], ['users', <Users size={15} />, `Athletes (${users.length})`]].map(([t, icon, label]) => (
          <button key={t} className={`profile-tab${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>
            {icon} {label}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {tab === 'coaches' && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {coaches.length === 0 && (
                    <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>No coaches found</td></tr>
                  )}
                  {coaches.map(c => (
                    <tr key={c._id}>
                      <td><strong>{c.name}</strong></td>
                      <td style={{ color: 'var(--muted)', fontSize: '.9rem' }}>{c.email}</td>
                      <td><Badge color={c.status==="approved"? 'green' : 'yellow'}>{c.status}</Badge></td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          {c.status != "approved" && (
                            <button className="btn btn--primary btn--sm" onClick={() => handleApprove(c._id)}>
                              <CheckCircle size={13} /> Approve
                            </button>
                          )}
                          {c.status == "approved" && (
                            <button className="btn btn--ghost btn--sm" style={{ color: '#dc2626', borderColor: '#fecaca' }} onClick={() => handleRevoke(c._id)}>
                              <XCircle size={13} /> Revoke
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'users' && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Gender</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {users.length === 0 && (
                    <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>No athletes found</td></tr>
                  )}
                  {users.map(u => (
                    <tr key={u._id}>
                      <td><strong>{u.name}</strong></td>
                      <td style={{ color: 'var(--muted)', fontSize: '.9rem' }}>{u.email}</td>
                      <td style={{ textTransform: 'capitalize', fontSize: '.88rem' }}>{u.gender || '—'}</td>
                      <td>
                        <button className="btn btn--ghost btn--sm" style={{ color: '#dc2626', borderColor: '#fecaca' }}
                          onClick={() => handleDeleteUser(u._id)}>
                          <Trash2 size={13} /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <style>{`
        .admin-table-wrap { overflow-x: auto; border-radius: var(--radius-lg); border: 1.5px solid var(--border); }
        .admin-table { width: 100%; border-collapse: collapse; background: white; }
        .admin-table th {
          padding: 14px 18px; text-align: left; font-size: .78rem;
          font-weight: 600; text-transform: uppercase; letter-spacing: .06em;
          color: var(--muted); background: var(--stone); border-bottom: 1px solid var(--border);
        }
        .admin-table td { padding: 14px 18px; border-bottom: 1px solid var(--border); }
        .admin-table tr:last-child td { border-bottom: none; }
        .admin-table tr:hover td { background: var(--green-50); }
        .profile-tab {
          display: flex; align-items: center; gap: 6px;
          padding: 8px 16px; border-radius: calc(var(--radius-md) - 4px);
          background: transparent; color: var(--mid); font-size: .88rem; font-weight: 500;
          transition: all var(--transition);
        }
        .profile-tab.active { background: white; color: var(--charcoal); box-shadow: 0 1px 3px rgba(0,0,0,.06); }
      `}</style>
    </PageLayout>
  );
}
