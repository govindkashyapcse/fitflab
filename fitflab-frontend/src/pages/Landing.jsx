import { Link } from 'react-router-dom';
import { ArrowRight, Dumbbell, Apple, Brain, Users, Zap, Star, ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useRequireAuth } from '../hooks/useRequireAuth';

const STATS = [
  { value: '10K+', label: 'Active Athletes' },
  { value: '500+', label: 'Workouts' },
  { value: '200+', label: 'Expert Coaches' },
  { value: '98%', label: 'Satisfaction Rate' },
];

const FEATURES = [
  {
    icon: <Dumbbell size={28} />,
    title: 'Smart Workouts',
    desc: 'Structured routines designed by approved coaches. Track reps, sets, and calories burned with precision.',
    tag: 'Training',
  },
  {
    icon: <Apple size={28} />,
    title: 'Nutrition Mastery',
    desc: 'Log meals, track macros, and hit your daily goals with a comprehensive food database.',
    tag: 'Nutrition',
  },
  {
    icon: <Brain size={28} />,
    title: 'Awareness Hub',
    desc: 'Expert-written wellness posts covering recovery, mindset, and performance optimization.',
    tag: 'Wellness',
  },
  {
    icon: <Users size={28} />,
    title: 'Coach-Led Community',
    desc: 'Work with verified, admin-approved coaches who bring expertise and accountability.',
    tag: 'Community',
  },
  {
    icon: <Zap size={28} />,
    title: 'Instant Progress',
    desc: 'Calorie-burn totals, nutrition summaries, and workout history — all in one dashboard.',
    tag: 'Analytics',
  },
  {
    icon: <Star size={28} />,
    title: 'Session Programs',
    desc: 'Follow curated multi-workout sessions tailored to your intensity preference.',
    tag: 'Programs',
  },
];

const MARQUEE_ITEMS = [
  'Strength Training', 'HIIT', 'Macro Tracking', 'Calorie Goals',
  'Cardio Sessions', 'Coach Approved', 'Wellness Posts', 'Muscle Gain',
  'Fat Loss', 'Recovery Tips', 'Protein Goals', 'Progress Tracking',
];

export default function Landing() {
  const heroRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => entries.forEach(e => e.target.classList.toggle('visible', e.isIntersecting)),
      { threshold: 0.12 }
    );
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="landing">

      {/* ── HERO ── */}
      <section className="hero" ref={heroRef}>
        <div className="hero__bg">
          <div className="hero__blob hero__blob--1" />
          <div className="hero__blob hero__blob--2" />
          <div className="hero__grid" />
        </div>

        <div className="container hero__content">
          <div className="hero__badge">
            <span className="hero__badge-dot" />
            Trusted by 10,000+ athletes worldwide
          </div>

          <h1 className="hero__title">
            The fitness platform<br />
            built for <em>real results</em>
          </h1>

          <p className="hero__subtitle">
            Train smarter with expert-designed workouts, master your nutrition,
            and connect with verified coaches — all in one place.
          </p>

          <div className="hero__cta">
            <Link to="/register" className="btn btn--primary btn--lg hero__btn-main">
              Start for free <ArrowRight size={18} />
            </Link>
            <Link to="/workouts" className="btn btn--outline btn--lg">
              Browse workouts
            </Link>
          </div>

          <div className="hero__proof">
            <div className="hero__avatars">
              {['A','B','C','D'].map((l,i) => (
                <div key={i} className="hero__av" style={{ background: ['#166534','#15803d','#16a34a','#22c55e'][i] }}>
                  {l}
                </div>
              ))}
            </div>
            <p className="hero__proof-text">
              <strong>Join thousands</strong> already crushing their goals
            </p>
          </div>
        </div>

        {/* Floating cards */}
        <div className="hero__float hero__float--1">
          <div className="float-card">
            <div className="float-card__icon" style={{ background: '#dcfce7', color: '#166534' }}>
              <Dumbbell size={18} />
            </div>
            <div>
              <div className="float-card__val">320 kcal</div>
              <div className="float-card__sub">burned today</div>
            </div>
          </div>
        </div>

        <div className="hero__float hero__float--2">
          <div className="float-card">
            <div className="float-card__icon" style={{ background: '#fef9c3', color: '#854d0e' }}>
              <Apple size={18} />
            </div>
            <div>
              <div className="float-card__val">1,840 kcal</div>
              <div className="float-card__sub">nutrition logged</div>
            </div>
          </div>
        </div>

        <div className="hero__float hero__float--3">
          <div className="float-card">
            <div style={{ display: 'flex', gap: 6 }}>
              {[1,2,3,4,5].map(i => <Star key={i} size={14} fill="#22c55e" color="#22c55e" />)}
            </div>
            <div className="float-card__sub" style={{ marginTop: 4 }}>Coach rated 5★</div>
          </div>
        </div>
      </section>

      {/* ── MARQUEE ── */}
      <div className="marquee-band">
        <div className="marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span key={i} className="marquee-item">
              <span className="marquee-dot" /> {item}
            </span>
          ))}
        </div>
      </div>

      {/* ── STATS ── */}
      <section className="stats-section">
        <div className="container">
          <div className="stats-grid">
            {STATS.map((s, i) => (
              <div key={i} className="stat-card reveal">
                <div className="stat-card__value">{s.value}</div>
                <div className="stat-card__label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="features-section">
        <div className="container">
          <div className="section-header reveal">
            <span className="section-tag">Everything you need</span>
            <h2 className="section-title">One platform.<br />Every fitness goal.</h2>
            <p className="section-desc">
              FitFlab brings together workouts, nutrition, and coaching into a seamless experience.
            </p>
          </div>

          <div className="features-grid">
            {FEATURES.map((f, i) => (
              <div key={i} className="feature-card reveal" style={{ animationDelay: `${i * 0.08}s` }}>
                <div className="feature-card__tag">{f.tag}</div>
                <div className="feature-card__icon">{f.icon}</div>
                <h3 className="feature-card__title">{f.title}</h3>
                <p className="feature-card__desc">{f.desc}</p>
                <div className="feature-card__arrow"><ChevronRight size={16} /></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="how-section">
        <div className="container">
          <div className="how-inner">
            <div className="how-text reveal">
              <span className="section-tag">How it works</span>
              <h2 className="section-title">Your fitness journey<br />starts in 3 steps</h2>
              <div className="steps">
                {[
                  { n: '01', t: 'Create your account', d: 'Sign up as an athlete in seconds. No credit card required.' },
                  { n: '02', t: 'Discover & log workouts', d: 'Browse coach-curated workouts and sessions, then log completions to track calories.' },
                  { n: '03', t: 'Fuel with nutrition', d: 'Search our food database, set daily macro targets, and log every meal.' },
                ].map((s, i) => (
                  <div key={i} className="step">
                    <div className="step__num">{s.n}</div>
                    <div>
                      <div className="step__title">{s.t}</div>
                      <div className="step__desc">{s.d}</div>
                    </div>
                  </div>
                ))}
              </div>
              <Link to="/register" className="btn btn--primary" style={{ marginTop: 32, alignSelf: 'flex-start' }}>
                Get started free <ArrowRight size={16} />
              </Link>
            </div>

            <div className="how-visual reveal">
              <div className="dashboard-preview">
                <div className="dp__header">
                  <div className="dp__dot" style={{ background: '#ff5f57' }} />
                  <div className="dp__dot" style={{ background: '#febc2e' }} />
                  <div className="dp__dot" style={{ background: '#28c840' }} />
                  <span style={{ marginLeft: 8, fontSize: '.78rem', color: 'var(--muted)' }}>Dashboard</span>
                </div>
                <div className="dp__body">
                  <div className="dp__greeting">Good morning, Athlete! 👋</div>
                  <div className="dp__cards">
                    {[
                      { l: 'Calories Burned', v: '420 kcal', c: '#dcfce7', tc: '#166534' },
                      { l: 'Calories Eaten', v: '1,840 kcal', c: '#fef9c3', tc: '#854d0e' },
                    ].map((c, i) => (
                      <div key={i} className="dp__card" style={{ background: c.c }}>
                        <div style={{ fontSize: '.72rem', color: c.tc, fontWeight: 600 }}>{c.l}</div>
                        <div style={{ fontSize: '1.3rem', fontWeight: 700, color: c.tc, fontFamily: 'var(--ff-mono)' }}>{c.v}</div>
                      </div>
                    ))}
                  </div>
                  <div className="dp__section-label">Recent Workouts</div>
                  {['Push-ups · 3×15 · 50 kcal', 'Squats · 4×12 · 80 kcal', 'Plank Hold · 3×60s · 30 kcal'].map((w, i) => (
                    <div key={i} className="dp__workout-row">
                      <div className="dp__workout-icon"><Dumbbell size={12} /></div>
                      <span style={{ fontSize: '.82rem' }}>{w}</span>
                    </div>
                  ))}
                  <div className="dp__progress-label">
                    <span>Nutrition Goal</span>
                    <span style={{ color: 'var(--green-700)', fontWeight: 600 }}>84%</span>
                  </div>
                  <div className="dp__bar">
                    <div className="dp__bar-fill" style={{ width: '84%' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── ROLES ── */}
      {/* <section className="roles-section">
        <div className="container">
          <div className="section-header reveal">
            <span className="section-tag">Built for everyone</span>
            <h2 className="section-title">Your role on FitFlab</h2>
          </div>
          <div className="roles-grid">
            {[
              {
                role: 'Athlete',
                emoji: '🏋️',
                desc: 'Sign up instantly and start logging workouts, tracking nutrition, and hitting goals.',
                perks: ['Browse all workouts & sessions', 'Log meals and workouts', 'Track calories & macros', 'Instant full access'],
                cta: '/register?role=athlete',
                ctaLabel: 'Join as Athlete',
                accent: 'var(--green-600)',
              },
              {
                role: 'Coach',
                emoji: '🎯',
                desc: 'Register as a coach and, once approved by admin, create workouts and nutrition content.',
                perks: ['Create & manage workouts', 'Build session programs', 'Add foods & awareness posts', 'Admin-verified badge'],
                cta: '/register?role=coach',
                ctaLabel: 'Apply as Coach',
                accent: 'var(--green-800)',
                featured: true,
              },
              {
                role: 'Admin',
                emoji: '🛡️',
                desc: 'Oversee the platform — approve coaches, manage users, and keep the community safe.',
                perks: ['Approve/revoke coaches', 'Manage all users', 'Platform oversight', 'Separate login portal'],
                cta: '/admin/login',
                ctaLabel: 'Admin Portal',
                accent: '#4a4a4a',
              },
            ].map((r, i) => (
              <div key={i} className={`role-card reveal${r.featured ? ' role-card--featured' : ''}`}>
                {r.featured && <div className="role-card__badge">Most Popular</div>}
                <div className="role-card__emoji">{r.emoji}</div>
                <h3 className="role-card__title" style={{ color: r.accent }}>{r.role}</h3>
                <p className="role-card__desc">{r.desc}</p>
                <ul className="role-card__perks">
                  {r.perks.map((p, pi) => (
                    <li key={pi}><span className="perk-check">✓</span>{p}</li>
                  ))}
                </ul>
                <Link to={r.cta} className="btn btn--primary" style={{ background: r.accent, width: '100%', justifyContent: 'center', marginTop: 'auto' }}>
                  {r.ctaLabel}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section> */}

      {/* ── CTA BANNER ── */}
      <section className="cta-banner">
        <div className="container">
          <div className="cta-inner reveal">
            <div className="cta-banner__leaf cta-banner__leaf--1">🍃</div>
            <div className="cta-banner__leaf cta-banner__leaf--2">🌿</div>
            <h2 className="cta-banner__title">Ready to transform your fitness?</h2>
            <p className="cta-banner__sub">Join FitFlab today — free, fast, and built for results.</p>
            <Link to="/register" className="btn btn--primary btn--lg" style={{ background: 'white', color: 'var(--green-800)' }}>
              Create free account <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="footer">
        <div className="container footer__inner">
          <div className="footer__brand">
            <div className="navbar__logo">
              <span className="navbar__logo-icon" style={{ width: 32, height: 32, background: 'var(--green-600)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                🌿
              </span>
              <span style={{ fontFamily: 'var(--ff-display)', fontWeight: 700, fontSize: '1.2rem' }}>
                Fit<em style={{ color: 'var(--green-600)', fontStyle: 'normal' }}>Flab</em>
              </span>
            </div>
            <p className="footer__tagline">Train. Eat. Thrive.</p>
          </div>
          <div className="footer__links">
            <div>
              <div className="footer__col-title">Platform</div>
              {['Workouts', 'Sessions', 'Nutrition', 'Awareness'].map(l => (
                <Link key={l} to={`/${l.toLowerCase()}`} className="footer__link">{l}</Link>
              ))}
            </div>
            <div>
              <div className="footer__col-title">Account</div>
              {[['Login', '/login'], ['Register', '/register'], ['Admin Portal', '/admin/login']].map(([l, to]) => (
                <Link key={l} to={to} className="footer__link">{l}</Link>
              ))}
            </div>
          </div>
        </div>
        <div className="footer__bottom">
          <div className="container">© 2025 FitFlab. Built with 💚 for fitness enthusiasts.</div>
        </div>
      </footer>

      <style>{`
        .landing { padding-top: 72px; overflow-x: hidden; }

        /* HERO */
        .hero {
          min-height: 92vh; display: flex; align-items: center;
          position: relative; overflow: hidden; padding: 80px 0 60px;
        }
        .hero__bg { position: absolute; inset: 0; z-index: 0; }
        .hero__blob {
          position: absolute; border-radius: 50%; filter: blur(80px); opacity: .35;
        }
        .hero__blob--1 {
          width: 600px; height: 600px; background: radial-gradient(circle, #bbf7d0, #86efac);
          top: -100px; right: -100px;
          animation: float 8s ease-in-out infinite;
        }
        .hero__blob--2 {
          width: 400px; height: 400px; background: radial-gradient(circle, #dcfce7, #f0fdf4);
          bottom: -80px; left: -60px;
          animation: float 10s ease-in-out infinite reverse;
        }
        .hero__grid {
          position: absolute; inset: 0;
          background-image: linear-gradient(var(--border) 1px, transparent 1px),
                            linear-gradient(90deg, var(--border) 1px, transparent 1px);
          background-size: 40px 40px; opacity: .5;
          mask-image: radial-gradient(ellipse at center, black 30%, transparent 80%);
        }
        .hero__content {
          position: relative; z-index: 1; max-width: 680px;
          margin-left: 180px;
          animation: fadeUp .8s ease both;
        }
        .hero__badge {
          display: inline-flex; align-items: center; gap: 8px;
          background: white; border: 1.5px solid var(--green-200);
          padding: 6px 16px; border-radius: 100px;
          font-size: .84rem; font-weight: 500; color: var(--green-700);
          margin-bottom: 28px; box-shadow: var(--shadow-sm);
        }
        .hero__badge-dot {
          width: 8px; height: 8px; border-radius: 50%; background: var(--green-500);
          animation: pulse-green 2s infinite;
        }
        @keyframes pulse-green {
          0%,100% { box-shadow: 0 0 0 0 rgba(34,197,94,.4); }
          50% { box-shadow: 0 0 0 8px rgba(34,197,94,0); }
        }
        .hero__title {
          font-family: var(--ff-display);
          font-size: clamp(2.8rem, 5vw, 4.2rem);
          font-weight: 900; line-height: 1.1; letter-spacing: -.02em;
          color: var(--charcoal); margin-bottom: 20px;
        }
        .hero__title em { color: var(--green-600); font-style: italic; }
        .hero__subtitle {
          font-size: 1.1rem; color: var(--mid); line-height: 1.7; margin-bottom: 36px; max-width: 520px;
        }
        .hero__cta { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 40px; }
        .hero__btn-main { animation: pulse-green 3s infinite; }
        .hero__proof { display: flex; align-items: center; gap: 12px; }
        .hero__avatars { display: flex; }
        .hero__av {
          width: 32px; height: 32px; border-radius: 50%; border: 2.5px solid white;
          display: flex; align-items: center; justify-content: center;
          color: white; font-weight: 700; font-size: .78rem;
          margin-left: -8px;
        }
        .hero__av:first-child { margin-left: 0; }
        .hero__proof-text { font-size: .9rem; color: var(--mid); }
        .hero__proof-text strong { color: var(--charcoal); }

        /* Floating cards */
        .hero__float {
          position: absolute; z-index: 2;
        }
        .hero__float--1 { right: 8%; top: 28%; animation: float 6s ease-in-out infinite; }
        .hero__float--2 { right: 12%; bottom: 22%; animation: float 7s ease-in-out infinite reverse; }
        .hero__float--3 { right: 32%; top: 18%; animation: float 9s ease-in-out infinite; }
        .float-card {
          background: white; border-radius: var(--radius-md);
          padding: 14px 18px; box-shadow: var(--shadow-lg);
          display: flex; align-items: center; gap: 12px;
          border: 1px solid var(--border); min-width: 160px;
        }
        .float-card__icon {
          width: 36px; height: 36px; border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .float-card__val { font-weight: 700; font-size: 1rem; font-family: var(--ff-mono); }
        .float-card__sub { font-size: .75rem; color: var(--muted); }

        /* MARQUEE */
        .marquee-band {
          background: var(--green-900); padding: 14px 0; overflow: hidden;
        }
        .marquee-track {
          display: flex; gap: 0; white-space: nowrap;
          animation: marquee 30s linear infinite;
          width: max-content;
        }
        .marquee-item {
          font-family: var(--ff-mono); font-size: .82rem; color: var(--green-300);
          padding: 0 24px; display: inline-flex; align-items: center; gap: 10px;
        }
        .marquee-dot { width: 4px; height: 4px; border-radius: 50%; background: var(--green-500); flex-shrink: 0; }

        /* STATS */
        .stats-section { padding: 80px 0; background: var(--stone); }
        .stats-grid {
          display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px;
          background: var(--border); border-radius: var(--radius-lg); overflow: hidden;
          box-shadow: var(--shadow-md);
        }
        .stat-card {
          background: white; padding: 40px 24px; text-align: center;
          opacity: 0; transform: translateY(20px); transition: all .5s ease;
        }
        .stat-card.visible { opacity: 1; transform: none; }
        .stat-card__value {
          font-family: var(--ff-display); font-size: 3rem; font-weight: 900;
          color: var(--green-600); line-height: 1;
        }
        .stat-card__label { font-size: .9rem; color: var(--muted); margin-top: 8px; font-weight: 500; }

        /* FEATURES */
        .features-section { padding: 100px 0; }
        .section-header { text-align: center; margin-bottom: 64px; }
        .section-tag {
          display: inline-block; background: var(--green-100); color: var(--green-700);
          padding: 4px 14px; border-radius: 100px; font-size: .82rem; font-weight: 600;
          margin-bottom: 16px; letter-spacing: .02em; text-transform: uppercase;
        }
        .section-title {
          font-family: var(--ff-display); font-size: clamp(2rem, 3vw, 3rem);
          font-weight: 900; line-height: 1.15; color: var(--charcoal); margin-bottom: 16px;
        }
        .section-desc { font-size: 1.05rem; color: var(--mid); max-width: 500px; margin: 0 auto; }
        .features-grid {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px;
        }
        .feature-card {
          background: white; border-radius: var(--radius-lg); padding: 32px;
          border: 1.5px solid var(--border); position: relative; overflow: hidden;
          opacity: 0; transform: translateY(24px); transition: all .5s ease;
          cursor: default;
        }
        .feature-card.visible { opacity: 1; transform: none; }
        .feature-card:hover {
          border-color: var(--green-300); box-shadow: var(--shadow-lg);
          transform: translateY(-4px);
        }
        .feature-card::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: linear-gradient(90deg, var(--green-400), var(--green-600));
          transform: scaleX(0); transform-origin: left;
          transition: transform var(--transition);
        }
        .feature-card:hover::before { transform: scaleX(1); }
        .feature-card__tag {
          font-size: .75rem; font-weight: 600; color: var(--green-700);
          background: var(--green-50); padding: 3px 10px; border-radius: 100px;
          display: inline-block; margin-bottom: 20px; letter-spacing: .04em;
        }
        .feature-card__icon {
          width: 52px; height: 52px; border-radius: var(--radius-md);
          background: var(--green-100); color: var(--green-700);
          display: flex; align-items: center; justify-content: center;
          margin-bottom: 16px;
        }
        .feature-card__title {
          font-family: var(--ff-display); font-size: 1.25rem; font-weight: 700;
          margin-bottom: 10px; color: var(--charcoal);
        }
        .feature-card__desc { font-size: .92rem; color: var(--mid); line-height: 1.65; }
        .feature-card__arrow {
          position: absolute; bottom: 20px; right: 20px;
          width: 28px; height: 28px; border-radius: 50%;
          background: var(--green-50); color: var(--green-600);
          display: flex; align-items: center; justify-content: center;
          opacity: 0; transition: opacity var(--transition);
        }
        .feature-card:hover .feature-card__arrow { opacity: 1; }

        /* HOW IT WORKS */
        .how-section { padding: 100px 0; background: var(--stone); }
        .how-inner {
          display: grid; grid-template-columns: 1fr 1fr; gap: 80px; align-items: center;
        }
        .how-text { display: flex; flex-direction: column; }
        .steps { margin-top: 32px; display: flex; flex-direction: column; gap: 24px; }
        .step { display: flex; gap: 20px; align-items: flex-start; }
        .step__num {
          font-family: var(--ff-mono); font-size: .75rem; font-weight: 700;
          color: var(--green-600); background: var(--green-100);
          padding: 4px 10px; border-radius: 6px; flex-shrink: 0; margin-top: 3px;
        }
        .step__title { font-weight: 600; color: var(--charcoal); margin-bottom: 4px; }
        .step__desc { font-size: .9rem; color: var(--mid); }

        /* Dashboard preview */
        .dashboard-preview {
          background: white; border-radius: var(--radius-lg);
          box-shadow: var(--shadow-lg); border: 1px solid var(--border); overflow: hidden;
        }
        .dp__header {
          display: flex; align-items: center; gap: 6px;
          padding: 12px 16px; background: var(--stone);
          border-bottom: 1px solid var(--border);
        }
        .dp__dot { width: 10px; height: 10px; border-radius: 50%; }
        .dp__body { padding: 20px; }
        .dp__greeting { font-weight: 600; font-size: .95rem; margin-bottom: 16px; }
        .dp__cards { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px; }
        .dp__card { padding: 12px 14px; border-radius: var(--radius-md); }
        .dp__section-label { font-size: .75rem; font-weight: 600; color: var(--muted); letter-spacing: .06em; text-transform: uppercase; margin-bottom: 10px; }
        .dp__workout-row {
          display: flex; align-items: center; gap: 10px;
          padding: 8px 0; border-bottom: 1px solid var(--border);
        }
        .dp__workout-row:last-of-type { border-bottom: none; }
        .dp__workout-icon {
          width: 24px; height: 24px; border-radius: 6px;
          background: var(--green-100); color: var(--green-700);
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .dp__progress-label {
          display: flex; justify-content: space-between;
          font-size: .8rem; margin: 16px 0 8px; font-weight: 500;
        }
        .dp__bar { height: 6px; background: var(--green-100); border-radius: 3px; overflow: hidden; }
        .dp__bar-fill { height: 100%; background: linear-gradient(90deg, var(--green-400), var(--green-600)); border-radius: 3px; }

        /* ROLES */
        .roles-section { padding: 100px 0; }
        .roles-grid {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px;
          margin-top: 48px; align-items: stretch;
        }
        .role-card {
          background: white; border-radius: var(--radius-lg); padding: 36px 28px;
          border: 1.5px solid var(--border); display: flex; flex-direction: column;
          gap: 12px; position: relative; opacity: 0; transform: translateY(24px);
          transition: all .5s ease;
        }
        .role-card.visible { opacity: 1; transform: none; }
        .role-card--featured {
          border-color: var(--green-400);
          box-shadow: 0 0 0 4px rgba(74,222,128,.15), var(--shadow-lg);
        }
        .role-card__badge {
          position: absolute; top: -14px; left: 50%; transform: translateX(-50%);
          background: var(--green-600); color: white; padding: 4px 16px;
          border-radius: 100px; font-size: .78rem; font-weight: 600; white-space: nowrap;
        }
        .role-card__emoji { font-size: 2.5rem; }
        .role-card__title { font-family: var(--ff-display); font-size: 1.5rem; font-weight: 800; }
        .role-card__desc { font-size: .9rem; color: var(--mid); line-height: 1.65; }
        .role-card__perks { list-style: none; display: flex; flex-direction: column; gap: 8px; flex: 1; }
        .role-card__perks li { display: flex; gap: 10px; font-size: .88rem; color: var(--mid); align-items: flex-start; }
        .perk-check { color: var(--green-600); font-weight: 700; flex-shrink: 0; }

        /* CTA BANNER */
        .cta-banner { padding: 80px 0; background: var(--green-900); }
        .cta-inner {
          text-align: center; position: relative;
          opacity: 0; transform: translateY(20px); transition: all .5s ease;
        }
        .cta-inner.visible { opacity: 1; transform: none; }
        .cta-banner__title {
          font-family: var(--ff-display); font-size: clamp(2rem, 3vw, 3rem);
          font-weight: 900; color: white; margin-bottom: 12px;
        }
        .cta-banner__sub { color: var(--green-200); margin-bottom: 32px; font-size: 1.05rem; }
        .cta-banner__leaf {
          position: absolute; font-size: 4rem; opacity: .2;
          pointer-events: none;
        }
        .cta-banner__leaf--1 { left: 5%; top: 0; transform: rotate(-20deg); }
        .cta-banner__leaf--2 { right: 5%; bottom: 0; transform: rotate(30deg); }

        /* FOOTER */
        .footer { background: var(--charcoal); color: var(--muted); padding: 60px 0 0; }
        .footer__inner { display: flex; justify-content: space-between; gap: 40px; padding-bottom: 48px; }
        .footer__brand { max-width: 200px; }
        .footer__tagline { font-size: .85rem; margin-top: 12px; color: var(--muted); }
        .footer__links { display: flex; gap: 60px; }
        .footer__col-title { font-size: .78rem; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: #888; margin-bottom: 16px; }
        .footer__link { display: block; font-size: .88rem; color: #aaa; margin-bottom: 10px; transition: color var(--transition); }
        .footer__link:hover { color: var(--green-400); }
        .footer__bottom { border-top: 1px solid rgba(255,255,255,.06); padding: 20px 0; font-size: .82rem; text-align: center; }

        /* Reveal animation */
        .reveal { opacity: 0; transform: translateY(28px); transition: opacity .6s ease, transform .6s ease; }
        .reveal.visible { opacity: 1; transform: none; }

        @media (max-width: 900px) {
          .features-grid { grid-template-columns: repeat(2, 1fr); }
          .roles-grid { grid-template-columns: 1fr; }
          .how-inner { grid-template-columns: 1fr; }
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
          .hero__float { display: none; }
          .footer__inner { flex-direction: column; }
          .hero__content {margin-left: 0px;}
        }
        @media (max-width: 600px) {
          .features-grid { grid-template-columns: 1fr; }
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </div>
  );
}
