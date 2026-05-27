// src/pages/AthleteDashboard.jsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame, Dumbbell, Apple, Target, TrendingUp,
  Calendar, ChevronRight, AlertCircle, CheckCircle,
  Droplets, Zap, Scale, User, ArrowRight, Clock,
  WeightIcon,
  ScaleIcon,
  Cake
} from 'lucide-react';
import { getProfile, getWorkoutLogs, getFoodLogs, getNutritionGoal } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/UI';

/* ── helpers ── */
const today     = () => new Date().toISOString().split('T')[0];
const startOf7  = () => { const d = new Date(); d.setDate(d.getDate() - 6); return d.toISOString().split('T')[0]; };
const startOf30 = () => { const d = new Date(); d.setDate(d.getDate() - 29); return d.toISOString().split('T')[0]; };

const calcBMI = (weightKg, heightCm) => {
  if (!weightKg || !heightCm) return null;
  const h = heightCm / 100;
  return +(weightKg / (h * h)).toFixed(1);
};

const bmiCategory = bmi => {
  if (!bmi) return { label: 'N/A', color: 'var(--muted)', bg: 'var(--stone)' };
  if (bmi < 18.5) return { label: 'Underweight', color: '#854d0e', bg: '#fef9c3' };
  if (bmi < 25)   return { label: 'Healthy',     color: '#166534', bg: '#dcfce7' };
  if (bmi < 30)   return { label: 'Overweight',  color: '#854d0e', bg: '#fef9c3' };
  return              { label: 'Obese',           color: '#991b1b', bg: '#fee2e2' };
};

const calcAge = dob => {
  if (!dob) return null;
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
};

const fmtDate = iso =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const pct = (val, target) =>
  target ? Math.min(100, Math.round((val / target) * 100)) : 0;

/* ── Ring progress component ── */
function Ring({ value, max, size = 80, stroke = 8, color = 'var(--green-500)', children }) {
  const r   = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const fill = circ - (circ * Math.min(pct(value, max), 100)) / 100;
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r}
          fill="none" stroke="var(--stone)" strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={r}
          fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={fill}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.4,0,.2,1)' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
      }}>
        {children}
      </div>
    </div>
  );
}

/* ── Mini bar ── */
function Bar({ value, max, color = 'var(--green-500)', height = 6 }) {
  return (
    <div style={{
      height, background: 'var(--stone)', borderRadius: height,
      overflow: 'hidden', width: '100%',
    }}>
      <div style={{
        height: '100%', width: `${pct(value, max)}%`,
        background: color, borderRadius: height,
        transition: 'width .6s cubic-bezier(.4,0,.2,1)',
        minWidth: value > 0 ? 4 : 0,
      }} />
    </div>
  );
}

export default function AthleteDashboard() {
  const { user } = useAuth();

  const [profile,   setProfile]   = useState(null);
  const [goal,      setGoal]      = useState(null);
  const [todayFood, setTodayFood] = useState(null);   // food logs for today
  const [weekFood,  setWeekFood]  = useState(null);   // food logs last 7 days
  const [todayWo,   setTodayWo]   = useState(null);   // workout logs today
  const [weekWo,    setWeekWo]    = useState(null);   // workout logs last 7 days
  const [monthWo,   setMonthWo]   = useState(null);   // workout logs last 30 days
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  // useEffect(() => {
  //   const t  = today();
  //   const s7 = startOf7();
  //   const s30 = startOf30();

  //   Promise.all([
  //     getProfile(),
  //     getNutritionGoal(),
  //     getFoodLogs(`?startDate=${t}&endDate=${t}`),
  //     getFoodLogs(`?startDate=${s7}&endDate=${t}`),
  //     getWorkoutLogs(`?startDate=${t}&endDate=${t}`),
  //     getWorkoutLogs(`?startDate=${s7}&endDate=${t}`),
  //     getWorkoutLogs(`?startDate=${s30}&endDate=${t}`),
  //   ])
  //     .then(([pr, gr, tf, wf, tw, ww, mw]) => {
  //       setProfile(pr.data.data);
  //       setGoal(gr.data.data);
  //       setTodayFood(tf.data.data);
  //       setWeekFood(wf.data.data);
  //       setTodayWo(tw.data.data);
  //       setWeekWo(ww.data.data);
  //       setMonthWo(mw.data.data);
  //     })
  //     .catch(() => setError('Failed to load dashboard data.'))
  //     .finally(() => setLoading(false));
  // }, []);
  // Replace the Promise.all inside useEffect with this:

  useEffect(() => {
    const t   = today();
    const s7  = startOf7();
    const s30 = startOf30();

    // Wrap goal fetch — 404 means no goal set yet, not a real error
    const safeGetGoal = () =>
      getNutritionGoal().catch(err => {
        if (err.response?.status === 404 || err.response?.status === 400) {
          return { data: { data: null } }; // treat as "no goal"
        }
        throw err; // real error — let it bubble
      });

    // Same pattern for logs — new athletes have none yet
    const safeGetFoodLogs = (params) =>
      getFoodLogs(params).catch(err => {
        if (err.response?.status === 404) {
          return { data: { data: { logs: [], totals: { calories: 0, protein: 0, carbs: 0, fats: 0 }, goal: null } } };
        }
        throw err;
      });

    const safeGetWorkoutLogs = (params) =>
      getWorkoutLogs(params).catch(err => {
        if (err.response?.status === 404) {
          return { data: { data: { logs: [], totalCaloriesBurned: 0 } } };
        }
        throw err;
      });

    Promise.all([
      getProfile(),
      safeGetGoal(),
      safeGetFoodLogs(`?startDate=${t}&endDate=${t}`),
      safeGetFoodLogs(`?startDate=${s7}&endDate=${t}`),
      safeGetWorkoutLogs(`?startDate=${t}&endDate=${t}`),
      safeGetWorkoutLogs(`?startDate=${s7}&endDate=${t}`),
      safeGetWorkoutLogs(`?startDate=${s30}&endDate=${t}`),
    ])
      .then(([pr, gr, tf, wf, tw, ww, mw]) => {
        setProfile(pr.data.data);
        setGoal(gr.data.data);         // null if not set
        setTodayFood(tf.data.data);
        setWeekFood(wf.data.data);
        setTodayWo(tw.data.data);
        setWeekWo(ww.data.data);
        setMonthWo(mw.data.data);
      })
      .catch(() => setError('Failed to load dashboard data.'))
      .finally(() => setLoading(false));
  }, []);

  const getBmiAngle = (bmi) => {
    if (!bmi) return -90;

    const min = 10;
    const max = 40;

    const clamped = Math.min(Math.max(bmi, min), max);

    // Map BMI to -90° → +90°
    return ((clamped - min) / (max - min)) * 180 - 90;
  };

  if (loading) return <div style={{ paddingTop: 100 }}><LoadingSpinner /></div>;

  if (error) return (
    <div style={{ paddingTop: 140, textAlign: 'center' }}>
      <AlertCircle size={40} style={{ color: '#dc2626', marginBottom: 12 }} />
      <p style={{ color: 'var(--muted)' }}>{error}</p>
    </div>
  );

  /* ── derived values ── */
  const bmi     = calcBMI(profile?.weight, profile?.height);
  const bmiMeta = bmiCategory(bmi);
  const age     = calcAge(profile?.dob);

  // Today nutrition
  const todayKcal    = todayFood?.totals?.calories   ?? 0;
  const todayProtein = todayFood?.totals?.protein     ?? 0;
  const todayCarbs   = todayFood?.totals?.carbs       ?? 0;
  const todayFats    = todayFood?.totals?.fats        ?? 0;

  // Goals
  const goalKcal    = goal?.caloriesTarget            ?? 0;
  const goalProtein = goal?.nutrientsTarget?.protein  ?? 0;
  const goalCarbs   = goal?.nutrientsTarget?.carbs    ?? 0;
  const goalFats    = goal?.nutrientsTarget?.fats     ?? 0;

  // Today workouts
  const todayWoLogs    = todayWo?.logs ?? [];
  const todayKcalBurned = todayWo?.totalCaloriesBurned ?? 0;

  // Week workouts
  const weekWoLogs     = weekWo?.logs ?? [];
  const weekKcalBurned = weekWo?.totalCaloriesBurned ?? 0;

  // Month workouts
  const monthWoLogs     = monthWo?.logs ?? [];
  const monthKcalBurned = monthWo?.totalCaloriesBurned ?? 0;

  // Net calories today
  const netKcal = todayKcal - todayKcalBurned;

  // Streak — count consecutive days from today backwards with ≥1 workout
  const woByDay = {};
  (weekWo?.logs ?? []).forEach(l => {
    const d = (l.date || l.createdAt || '').split('T')[0];
    if (d) woByDay[d] = (woByDay[d] || 0) + 1;
  });
  // check last 7 days
  let streak = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    if (woByDay[key]) streak++;
    else if (i > 0) break;  // gap — stop
  }

  // Recent logs (last 5 across 30d)
  const recentLogs = [...(monthWo?.logs ?? [])]
    .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
    .slice(0, 5);

  // Macro pct for calorie breakdown
  const proteinKcal = todayProtein * 4;
  const carbsKcal   = todayCarbs   * 4;
  const fatsKcal    = todayFats    * 9;
  const totalMacroKcal = proteinKcal + carbsKcal + fatsKcal || 1;

  return (
    <div className="adash-page">
      <div className="container">

        {/* ── Top greeting ── */}
        <div className="adash-greeting">
          <div>
            <div className="adash-greeting__label">Good {getTimeOfDay()}</div>
            <h1 className="adash-greeting__name">{user?.name?.split(' ')[0]}</h1>
            <p className="adash-greeting__sub">
              {todayWoLogs.length > 0
                ? `You've already logged ${todayWoLogs.length} workout${todayWoLogs.length > 1 ? 's' : ''} today. Keep it up!`
                : "You haven't logged a workout today yet. Let's go!"}
            </p>
          </div>
          <div className="adash-greeting__date">
            <Calendar size={14} />
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </div>
        </div>

        {/* Body stats card */}
        <div className="adash-body-grid horizontal" style={{marginBottom: '16px'}}>
          {/* LEFT → Gauge */}
          <div className="adash-bmi-gauge-card">
            <div className="adash-bmi-label">Your BMI</div>

            <div className="gauge-wrapper">
              <svg viewBox="0 0 200 120" className="gauge">

                {/* Background arcs */}
                <path d="M10 110 A90 90 0 0 1 60 20" className="arc under" />
                <path d="M60 20 A90 90 0 0 1 100 10" className="arc normal" />
                <path d="M100 10 A90 90 0 0 1 140 20" className="arc overweight" />
                <path d="M140 20 A90 90 0 0 1 190 110" className="arc obese" />

                {/* Needle */}
                <g
                  className="needle"
                  style={{
                    transform: `rotate(${getBmiAngle(bmi)}deg)`,
                    transformOrigin: "100px 100px" // ✅ center of circle
                  }}
                >
                  {/* Needle line pointing outward */}
                  <line x1="100" y1="100" x2="100" y2="30" />

                  {/* Center pivot */}
                  <circle cx="100" cy="100" r="5" />
                </g>

              </svg>

              <div className="gauge-center">
                <div className="bmi-value">{bmi}</div>
                <div className="bmi-text">{bmiMeta.label}</div>
              </div>
            </div>
          </div>

          {/* RIGHT → Stats */}
          <div className="adash-body-stats">
            {[
              { icon: <WeightIcon />, label: 'Weight', val: `${profile.weight} kg` },
              { icon: <ScaleIcon />, label: 'Height', val: `${profile.height} cm` },
              { icon: <Cake />, label: 'Age', val: age ? `${age} yrs` : '—' },
            ].map(({ icon, label, val }) => (
              <div key={label} className="adash-body-stat">
                <span className="adash-body-stat__icon">{icon}</span>
                <div>
                  <div className="adash-body-stat__val">{val}</div>
                  <div className="adash-body-stat__label">{label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Quick stats strip ── */}
        <div className="adash-strip">
          {[
            {
              icon: <Flame size={18} />,
              val: todayKcalBurned,
              unit: 'kcal burned',
              sub: 'today',
              bg: '#fee2e2', color: '#dc2626',
            },
            {
              icon: <Apple size={18} />,
              val: todayKcal,
              unit: 'kcal eaten',
              sub: goalKcal ? `of ${goalKcal} goal` : 'today',
              bg: '#dcfce7', color: '#166534',
            },
            {
              icon: <Dumbbell size={18} />,
              val: weekWoLogs.length,
              unit: 'workouts',
              sub: 'this week',
              bg: '#dbeafe', color: '#1d4ed8',
            },
            {
              icon: <Zap size={18} />,
              val: streak,
              unit: 'day streak',
              sub: streak > 0 ? '🔥 active' : 'start today',
              bg: '#fef9c3', color: '#854d0e',
            },
          ].map(({ icon, val, unit, sub, bg, color }, i) => (
            <div key={i} className="adash-strip-stat">
              <div className="adash-strip-stat__icon" style={{ background: bg, color }}>{icon}</div>
              <div>
                <div className="adash-strip-stat__val">{val}</div>
                <div className="adash-strip-stat__unit">{unit}</div>
                <div className="adash-strip-stat__sub">{sub}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Main grid ── */}
        <div className="adash-grid">

          {/* ── Col A: Nutrition ── */}
          <div className="adash-col">

            

            {/* Calorie ring card */}
            <div className="adash-card">
              <div className="adash-card__head">
                <div className="adash-card__title"><Apple size={16} /> Calories Today</div>
                <Link to="/nutrition" className="adash-card__link">Log food <ChevronRight size={13} /></Link>
              </div>

              {!goalKcal ? (
                <div className="adash-no-goal">
                  <Target size={28} />
                  <p>No nutrition goal set yet.</p>
                  <Link to="/nutrition" className="btn btn--primary btn--sm">Set Goal</Link>
                </div>
              ) : (
                <>
                  <div className="adash-ring-row">
                    <Ring value={todayKcal} max={goalKcal} size={100} stroke={10}
                      color={todayKcal > goalKcal ? '#ef4444' : 'var(--green-500)'}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontFamily: 'var(--ff-mono)', fontSize: '.95rem', fontWeight: 700, lineHeight: 1 }}>
                          {pct(todayKcal, goalKcal)}%
                        </div>
                      </div>
                    </Ring>

                    <div className="adash-kcal-summary">
                      <div className="adash-kcal-row">
                        <span className="adash-kcal-dot" style={{ background: 'var(--green-500)' }} />
                        <span className="adash-kcal-label">Consumed</span>
                        <span className="adash-kcal-val">{todayKcal} kcal</span>
                      </div>
                      <div className="adash-kcal-row">
                        <span className="adash-kcal-dot" style={{ background: '#ef4444' }} />
                        <span className="adash-kcal-label">Burned</span>
                        <span className="adash-kcal-val">{todayKcalBurned} kcal</span>
                      </div>
                      <div className="adash-kcal-divider" />
                      <div className="adash-kcal-row">
                        <span className="adash-kcal-dot" style={{ background: '#1d4ed8' }} />
                        <span className="adash-kcal-label">Net</span>
                        <span className="adash-kcal-val" style={{ color: netKcal > goalKcal ? '#dc2626' : 'var(--green-700)', fontWeight: 700 }}>
                          {netKcal} kcal
                        </span>
                      </div>
                      <div className="adash-kcal-row">
                        <span className="adash-kcal-dot" style={{ background: 'var(--muted)' }} />
                        <span className="adash-kcal-label">Remaining</span>
                        <span className="adash-kcal-val">
                          {Math.max(0, goalKcal - todayKcal)} kcal
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Macro bars */}
                  <div className="adash-macros">
                    {[
                      { label: 'Protein', val: todayProtein, target: goalProtein, color: '#1d4ed8', unit: 'g' },
                      { label: 'Carbs',   val: todayCarbs,   target: goalCarbs,   color: '#854d0e', unit: 'g' },
                      { label: 'Fats',    val: todayFats,    target: goalFats,    color: '#dc2626', unit: 'g' },
                    ].map(({ label, val, target, color, unit }) => (
                      <div key={label} className="adash-macro-row">
                        <div className="adash-macro-labels">
                          <span className="adash-macro-name">{label}</span>
                          <span className="adash-macro-val" style={{ color }}>
                            {val}{unit} <span style={{ color: 'var(--muted)', fontWeight: 400 }}>/ {target || '—'}{unit}</span>
                          </span>
                        </div>
                        <Bar value={val} max={target || 1} color={color} height={7} />
                      </div>
                    ))}
                  </div>

                  {/* Macro breakdown donut-bar */}
                  {todayKcal > 0 && (
                    <div className="adash-macro-bar-wrap">
                      <div className="adash-macro-bar">
                        {[
                          { w: (proteinKcal / totalMacroKcal) * 100, color: '#1d4ed8' },
                          { w: (carbsKcal   / totalMacroKcal) * 100, color: '#854d0e' },
                          { w: (fatsKcal    / totalMacroKcal) * 100, color: '#dc2626' },
                        ].map((s, i) => (
                          <div key={i} style={{
                            width: `${s.w}%`, background: s.color, height: '100%',
                            transition: 'width .5s ease',
                            borderRadius: i === 0 ? '4px 0 0 4px' : i === 2 ? '0 4px 4px 0' : 0,
                          }} />
                        ))}
                      </div>
                      <div className="adash-macro-legend">
                        {[
                          { label: 'Protein', color: '#1d4ed8', pct: Math.round((proteinKcal / totalMacroKcal) * 100) },
                          { label: 'Carbs',   color: '#854d0e', pct: Math.round((carbsKcal   / totalMacroKcal) * 100) },
                          { label: 'Fats',    color: '#dc2626', pct: Math.round((fatsKcal    / totalMacroKcal) * 100) },
                        ].map(({ label, color, pct: p }) => (
                          <span key={label} className="adash-macro-legend-item">
                            <span style={{ width: 8, height: 8, borderRadius: 2, background: color, display: 'inline-block' }} />
                            {label} {p}%
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Weekly nutrition card */}
            <div className="adash-card">
              <div className="adash-card__head">
                <div className="adash-card__title"><TrendingUp size={16} /> This Week's Nutrition</div>
              </div>
              <div className="adash-week-nut-grid">
                {[
                  { label: 'Avg daily kcal', val: weekFood?.logs?.length
                    ? Math.round((weekFood.totals?.calories ?? 0) / 7)
                    : 0, unit: 'kcal', color: 'var(--green-600)' },
                  { label: 'Total protein', val: weekFood?.totals?.protein ?? 0, unit: 'g',   color: '#1d4ed8' },
                  { label: 'Total carbs',   val: weekFood?.totals?.carbs   ?? 0, unit: 'g',   color: '#854d0e' },
                  { label: 'Total fats',    val: weekFood?.totals?.fats    ?? 0, unit: 'g',   color: '#dc2626' },
                ].map(({ label, val, unit, color }) => (
                  <div key={label} className="adash-week-nut-cell">
                    <div className="adash-week-nut-val" style={{ color }}>{val}<span style={{ fontSize: '.7rem', fontWeight: 500, color: 'var(--muted)' }}>{unit}</span></div>
                    <div className="adash-week-nut-label">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Col B: Workouts + Body ── */}
          <div className="adash-col">

            {/* Workout summary card */}
            <div className="adash-card">
              <div className="adash-card__head">
                <div className="adash-card__title"><Dumbbell size={16} /> Workout Summary</div>
                <Link to="/workouts" className="adash-card__link">Browse <ChevronRight size={13} /></Link>
              </div>

              <div className="adash-wo-periods">
                {[
                  { label: 'Today',      logs: todayWoLogs.length,   kcal: todayKcalBurned  },
                  { label: 'This week',  logs: weekWoLogs.length,    kcal: weekKcalBurned   },
                  { label: 'This month', logs: monthWoLogs.length,   kcal: monthKcalBurned  },
                ].map(({ label, logs, kcal }) => (
                  <div key={label} className="adash-wo-period">
                    <div className="adash-wo-period__label">{label}</div>
                    <div className="adash-wo-period__sessions">
                      <strong>{logs}</strong> session{logs !== 1 ? 's' : ''}
                    </div>
                    <div className="adash-wo-period__kcal">
                      <Flame size={11} /> {kcal} kcal
                    </div>
                  </div>
                ))}
              </div>

              {/* Streak visual */}
              <div className="adash-streak-wrap">
                <div className="adash-streak-label">
                  <Zap size={14} style={{ color: '#854d0e' }} /> 7-day activity
                </div>
                <div className="adash-streak-dots">
                  {Array.from({ length: 7 }).map((_, i) => {
                    const d = new Date();
                    d.setDate(d.getDate() - (6 - i));
                    const key   = d.toISOString().split('T')[0];
                    const count = woByDay[key] || 0;
                    const isToday = key === today();
                    return (
                      <div key={i} className="adash-streak-day">
                        <div
                          className="adash-streak-dot"
                          style={{
                            background: count > 0 ? 'var(--green-500)' : 'var(--stone)',
                            border: isToday ? '2px solid var(--green-400)' : '2px solid transparent',
                            transform: count > 0 ? 'scale(1.15)' : 'scale(1)',
                          }}
                          title={`${fmtDate(d.toISOString())}: ${count} workout${count !== 1 ? 's' : ''}`}
                        />
                        <span className="adash-streak-day-label">
                          {d.toLocaleDateString('en-IN', { weekday: 'narrow' })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent logs */}
              {recentLogs.length > 0 && (
                <div className="adash-recent">
                  <div className="adash-recent-title">Recent sessions</div>
                  {recentLogs.map((log, i) => (
                    <div key={log._id || i} className="adash-recent-row">
                      <div className="adash-recent-icon"><Dumbbell size={13} /></div>
                      <div className="adash-recent-info">
                        <div className="adash-recent-name">
                          {log.workout?.name || log.workoutId || 'Workout'}
                        </div>
                        <div className="adash-recent-date">
                          <Clock size={10} />
                          {fmtDate(log.date || log.createdAt)}
                        </div>
                      </div>
                      <div className="adash-recent-kcal">
                        <Flame size={11} />
                        {log.workout?.caloriesBurn ?? '—'} kcal
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {recentLogs.length === 0 && (
                <div className="adash-empty-hint">
                  <Dumbbell size={24} />
                  <p>No workouts logged yet.</p>
                  <Link to="/workouts" className="btn btn--primary btn--sm">
                    Find a workout <ArrowRight size={13} />
                  </Link>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* ── Quick actions ── */}
        {/* <div className="adash-actions-row">
          {[
            { icon: <Dumbbell size={18} />, label: 'Browse Workouts',  to: '/workouts',  color: '#dcfce7', tc: '#166534' },
            { icon: <Apple    size={18} />, label: 'Log Food',         to: '/nutrition', color: '#fef9c3', tc: '#854d0e' },
            { icon: <Target   size={18} />, label: 'View Sessions',    to: '/sessions',  color: '#dbeafe', tc: '#1d4ed8' },
            { icon: <Droplets size={18} />, label: 'Wellness Tips',    to: '/awareness', color: '#ede9fe', tc: '#7c3aed' },
          ].map(({ icon, label, to, color, tc }) => (
            <Link key={to} to={to} className="adash-action-card">
              <div className="adash-action-card__icon" style={{ background: color, color: tc }}>{icon}</div>
              <span className="adash-action-card__label">{label}</span>
              <ChevronRight size={14} style={{ color: 'var(--muted)', marginLeft: 'auto' }} />
            </Link>
          ))}
        </div> */}
      </div>

      <style>{`
        .adash-page {
          padding: 100px 0 60px; min-height: 100vh; background: var(--stone);
        }

        /* ── Greeting ── */
        .adash-greeting {
          display: flex; align-items: flex-start; justify-content: space-between;
          flex-wrap: wrap; gap: 12px; margin-bottom: 28px;
        }
        .adash-greeting__label {
          font-size: .78rem; text-transform: uppercase; letter-spacing: .08em;
          color: var(--green-600); font-weight: 600; margin-bottom: 4px;
        }
        .adash-greeting__name {
          font-family: var(--ff-display); font-size: 2rem; font-weight: 900;
          color: var(--charcoal); line-height: 1;
        }
        .adash-greeting__sub { font-size: .9rem; color: var(--muted); margin-top: 6px; }
        .adash-greeting__date {
          display: flex; align-items: center; gap: 6px;
          font-size: .82rem; color: var(--muted); background: white;
          padding: 6px 14px; border-radius: 100px; border: 1.5px solid var(--border);
          white-space: nowrap;
        }

        /* ── Strip ── */
        .adash-strip {
          display: grid; grid-template-columns: repeat(4, 1fr);
          gap: 12px; margin-bottom: 24px;
        }
        .adash-strip-stat {
          display: flex; align-items: center; gap: 12px;
          background: white; border-radius: var(--radius-md); padding: 16px;
          border: 1.5px solid var(--border);
        }
        .adash-strip-stat__icon {
          width: 40px; height: 40px; border-radius: var(--radius-md);
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .adash-strip-stat__val {
          font-family: var(--ff-mono); font-size: 1.25rem; font-weight: 700;
          line-height: 1; color: var(--charcoal);
        }
        .adash-strip-stat__unit { font-size: .78rem; color: var(--mid); margin-top: 2px; }
        .adash-strip-stat__sub  { font-size: .72rem; color: var(--muted); margin-top: 1px; }

        /* ── Main grid ── */
        .adash-grid {
          display: grid; grid-template-columns: 1fr 1fr; gap: 20px;
          margin-bottom: 20px;
        }
        .adash-col { display: flex; flex-direction: column; gap: 20px; }

        /* ── Card base ── */
        .adash-card {
          background: white; border-radius: var(--radius-md); padding: 24px;
          border: 1.5px solid var(--border); box-shadow: var(--shadow-sm);
        }
        .adash-card__head {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 20px;
        }
        .adash-card__title {
          display: flex; align-items: center; gap: 7px;
          font-family: var(--ff-display); font-size: 1rem; font-weight: 700;
          color: var(--charcoal);
        }
        .adash-card__link {
          display: flex; align-items: center; gap: 2px;
          font-size: .78rem; color: var(--green-700); font-weight: 600;
          transition: gap var(--transition);
        }
        .adash-card__link:hover { gap: 5px; }

        /* ── Ring row ── */
        .adash-ring-row {
          display: flex; align-items: center; gap: 20px; margin-bottom: 20px;
        }
        .adash-kcal-summary { flex: 1; display: flex; flex-direction: column; gap: 7px; }
        .adash-kcal-row {
          display: flex; align-items: center; gap: 8px; font-size: .84rem;
        }
        .adash-kcal-dot {
          width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
        }
        .adash-kcal-label { flex: 1; color: var(--mid); }
        .adash-kcal-val   { font-family: var(--ff-mono); font-weight: 600; color: var(--charcoal); }
        .adash-kcal-divider {
          height: 1px; background: var(--border); margin: 3px 0;
        }

        /* ── Macros ── */
        .adash-macros { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
        .adash-macro-row { display: flex; flex-direction: column; gap: 5px; }
        .adash-macro-labels {
          display: flex; justify-content: space-between; align-items: center;
          font-size: .8rem;
        }
        .adash-macro-name { font-weight: 600; color: var(--mid); }
        .adash-macro-val  { font-family: var(--ff-mono); font-weight: 700; font-size: .8rem; }

        /* Macro breakdown bar */
        .adash-macro-bar-wrap { margin-top: 4px; }
        .adash-macro-bar {
          display: flex; height: 10px; border-radius: 5px; overflow: hidden;
          background: var(--stone); margin-bottom: 6px;
        }
        .adash-macro-legend {
          display: flex; gap: 12px; flex-wrap: wrap;
        }
        .adash-macro-legend-item {
          display: flex; align-items: center; gap: 5px;
          font-size: .72rem; color: var(--muted); font-weight: 500;
        }

        /* No goal state */
        .adash-no-goal {
          text-align: center; padding: 28px 16px;
          display: flex; flex-direction: column; align-items: center; gap: 10px;
          color: var(--muted);
        }
        .adash-no-goal p { font-size: .9rem; }

        /* ── Week nutrition ── */
        .adash-week-nut-grid {
          display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;
        }
        .adash-week-nut-cell {
          background: var(--stone); border-radius: var(--radius-md); padding: 12px 14px;
        }
        .adash-week-nut-val {
          font-family: var(--ff-mono); font-size: 1.3rem; font-weight: 700;
          line-height: 1; margin-bottom: 4px;
          display: flex; align-items: flex-end; gap: 3px;
        }
        .adash-week-nut-label { font-size: .76rem; color: var(--muted); }

        /* ── Workout periods ── */
        .adash-wo-periods {
          display: grid; grid-template-columns: repeat(3, 1fr);
          gap: 2px; background: var(--border); border-radius: var(--radius-md);
          overflow: hidden; margin-bottom: 20px;
        }
        .adash-wo-period {
          background: white; padding: 14px 12px; text-align: center;
        }
        .adash-wo-period__label   { font-size: .72rem; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; font-weight: 600; margin-bottom: 6px; }
        .adash-wo-period__sessions { font-size: .95rem; font-weight: 600; color: var(--charcoal); margin-bottom: 4px; }
        .adash-wo-period__kcal    { font-size: .75rem; color: #dc2626; font-family: var(--ff-mono); display: flex; align-items: center; justify-content: center; gap: 3px; }

        /* Streak dots */
        .adash-streak-wrap { margin-bottom: 20px; }
        .adash-streak-label {
          display: flex; align-items: center; gap: 5px;
          font-size: .76rem; font-weight: 600; color: var(--muted); margin-bottom: 10px;
          text-transform: uppercase; letter-spacing: .05em;
        }
        .adash-streak-dots { display: flex; gap: 6px; }
        .adash-streak-day  { display: flex; flex-direction: column; align-items: center; gap: 4px; flex: 1; }
        .adash-streak-dot  {
          width: 28px; height: 28px; border-radius: 50%;
          transition: all .3s ease; cursor: default;
        }
        .adash-streak-day-label { font-size: .66rem; color: var(--muted); font-weight: 600; }

        /* Recent logs */
        .adash-recent { border-top: 1px solid var(--border); padding-top: 16px; }
        .adash-recent-title {
          font-size: .72rem; text-transform: uppercase; letter-spacing: .06em;
          color: var(--muted); font-weight: 600; margin-bottom: 10px;
        }
        .adash-recent-row {
          display: flex; align-items: center; gap: 10px;
          padding: 8px 0; border-bottom: 1px solid var(--border);
        }
        .adash-recent-row:last-child { border-bottom: none; }
        .adash-recent-icon {
          width: 28px; height: 28px; border-radius: 7px;
          background: var(--green-100); color: var(--green-700);
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .adash-recent-info { flex: 1; min-width: 0; }
        .adash-recent-name {
          font-size: .86rem; font-weight: 600; color: var(--charcoal);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .adash-recent-date {
          display: flex; align-items: center; gap: 4px;
          font-size: .72rem; color: var(--muted); margin-top: 1px;
        }
        .adash-recent-kcal {
          display: flex; align-items: center; gap: 3px;
          font-size: .76rem; color: #dc2626; font-family: var(--ff-mono);
          font-weight: 600; flex-shrink: 0;
        }

        /* Empty state */
        .adash-empty-hint {
          text-align: center; padding: 24px 0;
          display: flex; flex-direction: column; align-items: center; gap: 8px;
          color: var(--muted); border-top: 1px solid var(--border);
        }
        .adash-empty-hint p { font-size: .88rem; }

        /* ── BMI card ── */
        .horizontal {
          display: flex;
          gap: 24px;
          align-items: center;
        }

        /* Gauge Card */
        .adash-bmi-gauge-card {
          flex: 1;
          padding: 20px;
          border-radius: 16px;
          background: white;
          text-align: center;
        }

        .gauge-wrapper {
          position: relative;
          width: 100%;
          max-width: 260px;
          margin: auto;
        }

        .gauge {
          width: 100%;
        }

        /* Arcs */
        .arc {
          fill: none;
          stroke-width: 16;
          stroke-linecap: round;
        }

        .arc.under { stroke: #60a5fa; }
        .arc.normal { stroke: #22c55e; }
        .arc.overweight { stroke: #fbbf24; }
        .arc.obese { stroke: #ef4444; }

        /* Needle */
        .needle line {
          stroke: #111;
          stroke-width: 3;
          stroke-linecap: round;
        }

        .needle circle {
          fill: #111;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));
        }

        /* Center Text */
        .gauge-center {
          position: absolute;
          bottom: 10px;
          left: 50%;
          transform: translateX(-50%);
        }

        .bmi-value {
          font-size: 28px;
          font-weight: 700;
          color: #16a34a;
        }

        .bmi-text {
          font-size: 14px;
          color: #6b7280;
        }

        /* Stats */
        .adash-body-stats {
          flex: 1;
          padding: 20px;
          border-radius: 16px;
          background: white;
          text-align: center;
          height: 224px;
        }

        /* Body stats list */
        .adash-body-stats { display: flex; justify-content: space-around; }
        .adash-body-stat {
          display: flex; align-items: center; gap: 10px;
          border-radius: var(--radius-md); padding: 10px 12px;
        }
        .adash-body-stat__icon { font-size: 1.1rem; }
        .adash-body-stat__val   { font-weight: 700; font-size: .9rem; color: var(--charcoal); }
        .adash-body-stat__label { font-size: .72rem; color: var(--muted); }

        /* ── Quick actions ── */
        .adash-actions-row {
          display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px;
        }
        .adash-action-card {
          display: flex; align-items: center; gap: 12px;
          background: white; border-radius: var(--radius-lg); padding: 14px 16px;
          border: 1.5px solid var(--border); transition: all var(--transition);
          text-decoration: none; color: inherit;
        }
        .adash-action-card:hover {
          box-shadow: var(--shadow-md); transform: translateY(-2px);
          border-color: var(--green-200);
        }
        .adash-action-card__icon {
          width: 36px; height: 36px; border-radius: 10px;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .adash-action-card__label { font-size: .85rem; font-weight: 600; color: var(--charcoal); }

        @media (max-width: 1024px) {
          .adash-strip { grid-template-columns: repeat(2, 1fr); }
          .adash-actions-row { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 768px) {
          .adash-grid { grid-template-columns: 1fr; }
          .adash-strip { grid-template-columns: repeat(2, 1fr); }
          .adash-body-grid { grid-template-columns: 1fr; }
          .adash-actions-row { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 480px) {
          .adash-strip { grid-template-columns: 1fr 1fr; }
          .adash-wo-periods { grid-template-columns: 1fr; }
          .adash-week-nut-grid { grid-template-columns: 1fr; }
          .adash-actions-row { grid-template-columns: 1fr 1fr; }
        }
      `}</style>
    </div>
  );
}

/* helper */
function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}