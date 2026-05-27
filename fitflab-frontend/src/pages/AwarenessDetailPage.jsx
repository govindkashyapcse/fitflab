import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, Trash2, Clock, User,
  Calendar, ChevronRight, Share2, Check
} from 'lucide-react';
import { getAwarenessOne, getAwareness, deleteAwareness } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/UI';
import { mediaUrl } from '../utils/mediaUrl';

/* ── helpers ── */
const fmt = iso =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

const readingTime = text => {
  const words = text?.trim().split(/\s+/).length || 0;
  return Math.max(1, Math.ceil(words / 200)); // avg 200 wpm
};

/* Render plain text content — splits on blank lines into paragraphs */
function RichContent({ text }) {
  if (!text) return null;
  const paras = text.split(/\n\n+/).filter(Boolean);
  return (
    <div className="aw-content">
      {paras.map((p, i) => {
        // Lines starting with "# " → heading
        if (p.startsWith('# '))
          return <h2 key={i} className="aw-content__h2">{p.slice(2)}</h2>;
        if (p.startsWith('## '))
          return <h3 key={i} className="aw-content__h3">{p.slice(3)}</h3>;
        // Lines starting with "- " → bullet list
        if (p.split('\n').every(l => l.startsWith('- ')))
          return (
            <ul key={i} className="aw-content__list">
              {p.split('\n').map((l, j) => (
                <li key={j}>{l.slice(2)}</li>
              ))}
            </ul>
          );
        // Default paragraph — preserve single line breaks within
        return (
          <p key={i} className="aw-content__para">
            {p.split('\n').map((line, j) => (
              <span key={j}>{line}{j < p.split('\n').length - 1 && <br />}</span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export default function AwarenessDetailPage() {
  const { id }      = useParams();
  const navigate    = useNavigate();
  const { user }    = useAuth();
  const isCoach     = user?.role === 'coach' || user?.role === 'admin';

  const [post, setPost]       = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied]   = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getAwarenessOne(id),
      getAwareness(),
    ])
      .then(([postRes, allRes]) => {
        setPost(postRes.data.data);
        const others = (allRes.data.data || []).filter(p => p._id !== id);
        setRelated(others.slice(0, 4));
      })
      .catch(() => setError('Failed to load post.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    if (!confirm('Permanently delete this post?')) return;
    setDeleting(true);
    try {
      await deleteAwareness(id);
      navigate('/awareness');
    } catch {
      setDeleting(false);
      alert('Failed to delete post.');
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  /* ── loading / error ── */
  if (loading) return <div style={{ paddingTop: 80 }}><LoadingSpinner /></div>;

  if (error || !post) return (
    <div style={{ paddingTop: 120, textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: 16 }}>⚠️</div>
      <p style={{ color: 'var(--muted)', marginBottom: 20 }}>{error || 'Post not found'}</p>
      <Link to="/awareness" className="btn btn--primary"
        style={{ display: 'inline-flex', gap: 6 }}>
        <ArrowLeft size={16} /> Back to Awareness
      </Link>
    </div>
  );

  const title   = post.title || post.name || 'Untitled';
  const content = post.description || '';
  const mins    = readingTime(content);

  return (
    <div className="aw-page">

      {/* ── Sticky breadcrumb ── */}
      {/* <div className="aw-breadcrumb">
        <div className="container">
          <Link to="/awareness" className="aw-back">
            <ArrowLeft size={16} /> Awareness
          </Link>
          <span className="aw-breadcrumb__sep">/</span>
          <span className="aw-breadcrumb__cur">{title}</span>
        </div>
      </div> */}

      {/* ── Hero ── */}
      <div className="aw-hero">
        {post.thumbnail && (
          <>
            <img src={mediaUrl(post.thumbnail)} alt={title} className="aw-hero__bg" />
            <div className="aw-hero__overlay" />
          </>
        )}
        <div className={`container aw-hero__inner${post.thumbnail ? ' aw-hero__inner--over-img' : ''}`}>
          <div className="aw-hero__tag">
            <BookOpen size={13} /> Wellness Post
          </div>
          <h1 className="aw-hero__title">{title}</h1>
          <div className="aw-hero__meta">
            <span className="aw-hero__meta-item">
              <User size={14} />
              {post.createdBy?.name || 'Coach'}
            </span>
            {post.createdAt && (
              <span className="aw-hero__meta-item">
                <Calendar size={14} />
                {fmt(post.createdAt)}
              </span>
            )}
            <span className="aw-hero__meta-item">
              <Clock size={14} />
              {mins} min read
            </span>
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="container aw-body">

        {/* ── Article column ── */}
        <div className="aw-article">

          {/* Toolbar */}
          <div className="aw-toolbar">
            <div className="aw-toolbar__reading">
              <div className="aw-toolbar__dot" />
              {mins} min read · {content.trim().split(/\s+/).length} words
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn--ghost btn--sm aw-share-btn" onClick={handleShare}>
                {copied ? <><Check size={14} /> Copied!</> : <><Share2 size={14} /> Share</>}
              </button>
              {isCoach && (
                <button
                  className="btn btn--ghost btn--sm"
                  style={{ color: '#dc2626', borderColor: '#fecaca' }}
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  <Trash2 size={14} />
                  {deleting ? 'Deleting…' : 'Delete'}
                </button>
              )}
            </div>
          </div>

          {/* Divider */}
          <div className="aw-divider" />

          {/* Content */}
          {content
            ? <RichContent text={content} />
            : (
              <div className="aw-no-content">
                <BookOpen size={32} />
                <p>This post has no content yet.</p>
              </div>
            )
          }

          {/* Author card */}
          <div className="aw-author-card">
            <div className="aw-author-card__avatar">
              {(post.createdBy?.name || 'C').charAt(0).toUpperCase()}
            </div>
            <div className="aw-author-card__info">
              <div className="aw-author-card__label">Written by</div>
              <div className="aw-author-card__name">{post.createdBy?.name || 'FitFlab Coach'}</div>
              {post.createdBy?.email && (
                <div className="aw-author-card__email">{post.createdBy.email}</div>
              )}
            </div>
          </div>

          {/* Bottom nav */}
          <div className="aw-bottom-nav">
            <Link to="/awareness" className="btn btn--ghost btn--sm">
              <ArrowLeft size={14} /> All Posts
            </Link>
          </div>
        </div>

        {/* ── Sidebar ── */}
        <aside className="aw-sidebar">

          {/* Table of contents — headings from content */}
          {(() => {
            const headings = content
              .split('\n')
              .filter(l => l.startsWith('# ') || l.startsWith('## '));
            return headings.length > 0 ? (
              <div className="aw-toc">
                <div className="aw-sidebar-title">In this article</div>
                <ul className="aw-toc__list">
                  {headings.map((h, i) => (
                    <li key={i} className={`aw-toc__item${h.startsWith('## ') ? ' aw-toc__item--sub' : ''}`}>
                      <span className="aw-toc__dot" />
                      {h.replace(/^#{1,2} /, '')}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null;
          })()}

          {/* Quick facts */}
          <div className="aw-quick-facts">
            <div className="aw-sidebar-title">Quick facts</div>
            {[
              { label: 'Author',      val: post.createdBy?.name || 'Coach' },
              { label: 'Published',   val: post.createdAt ? fmt(post.createdAt) : '—' },
              { label: 'Read time',   val: `${mins} min` },
              { label: 'Word count',  val: content.trim().split(/\s+/).length },
            ].map(({ label, val }) => (
              <div key={label} className="aw-fact-row">
                <span className="aw-fact-row__label">{label}</span>
                <span className="aw-fact-row__val">{val}</span>
              </div>
            ))}
          </div>

          {/* Related posts */}
          {related.length > 0 && (
            <div className="aw-related">
              <div className="aw-sidebar-title">More posts</div>
              <div className="aw-related-list">
                {related.map(r => (
                  <Link key={r._id} to={`/awareness/${r._id}`} className="aw-related-card">
                    <div className="aw-related-thumb">
                      {r.thumbnail
                        ? <img src={r.thumbnail} alt={r.name} />
                        : <BookOpen size={16} />
                      }
                    </div>
                    <div className="aw-related-info">
                      <div className="aw-related-name">{r.title || r.name || 'Untitled'}</div>
                      <div className="aw-related-by">{r.createdBy?.name || 'Coach'}</div>
                    </div>
                    <ChevronRight size={14} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      <style>{`
        .aw-page { padding-top: 72px; min-height: 100vh; background: var(--stone); }

        /* ── Breadcrumb ── */
        .aw-breadcrumb {
          background: white; border-bottom: 1px solid var(--border);
          padding: 14px 0; position: sticky; top: 72px; z-index: 50;
        }
        .aw-breadcrumb .container {
          display: flex; align-items: center; gap: 10px; font-size: .88rem;
        }
        .aw-back {
          display: flex; align-items: center; gap: 6px;
          color: var(--green-700); font-weight: 500;
          transition: gap var(--transition);
        }
        .aw-back:hover { gap: 10px; }
        .aw-breadcrumb__sep { color: var(--border); }
        .aw-breadcrumb__cur {
          color: var(--mid); white-space: nowrap;
          overflow: hidden; text-overflow: ellipsis; max-width: 320px;
        }

        /* ── Hero ── */
        .aw-hero {
          position: relative;
          min-height: 320px; display: flex; align-items: flex-end; overflow: hidden;
          margin-top: 24px;
        }
        .aw-hero__bg {
          position: absolute; inset: 0; width: 80%; height: 100%;
          top: 50%;
          left: 50%;
          border-radius: var(--radius-md);
          transform: translate(-50%, -50%);
          object-fit: cover; opacity: .95;
        }
        .aw-hero__overlay {
          position: absolute; inset: 0;
        }
        .aw-hero__inner {
          position: relative; z-index: 1;
          padding-top: 60px; padding-bottom: 48px;
        }
        .aw-hero__inner--over-img { padding-top: 80px; }
        .aw-hero__tag {
          display: inline-flex; align-items: center; gap: 6px;
          background: rgba(255,255,255,.12); color: var(--green-300);
          border: 1px solid rgba(255,255,255,.2);
          padding: 4px 12px; border-radius: 100px;
          font-size: .76rem; font-weight: 600; letter-spacing: .04em;
          text-transform: uppercase; margin-bottom: 14px;
        }
        .aw-hero__title {
          font-family: var(--ff-display);
          font-size: clamp(1.8rem, 3.5vw, 3rem);
          font-weight: 900; line-height: 1.15; color: white;
          margin-bottom: 18px; max-width: 760px;
        }
        .aw-hero__meta {
          display: flex; align-items: center; gap: 20px; flex-wrap: wrap;
        }
        .aw-hero__meta-item {
          display: flex; align-items: center; gap: 6px;
          font-size: .84rem; color: var(--green-200);
        }

        /* ── Body layout ── */
        .aw-body {
          display: grid;
          grid-template-columns: 1fr 300px;
          gap: 32px; padding-top: 36px; padding-bottom: 80px;
          align-items: flex-start;
        }

        /* ── Article ── */
        .aw-article {
          background: white; border-radius: var(--radius-xl);
          border: 1.5px solid var(--border); overflow: hidden;
          box-shadow: var(--shadow-sm);
        }

        /* Toolbar */
        .aw-toolbar {
          display: flex; align-items: center; justify-content: space-between;
          gap: 12px; padding: 16px 32px; flex-wrap: wrap;
        }
        .aw-toolbar__reading {
          display: flex; align-items: center; gap: 8px;
          font-size: .82rem; color: var(--muted); font-family: var(--ff-mono);
        }
        .aw-toolbar__dot {
          width: 8px; height: 8px; border-radius: 50%; background: var(--green-500);
          animation: pulse-dot 2s infinite;
        }
        @keyframes pulse-dot {
          0%,100% { opacity: 1; } 50% { opacity: .4; }
        }
        .aw-share-btn { transition: all var(--transition); }

        /* Divider */
        .aw-divider {
          height: 3px;
          background: linear-gradient(90deg, var(--green-400), var(--green-600), var(--green-400));
        }

        /* ── Rich content ── */
        .aw-content { padding: 40px 32px; }
        .aw-content__para {
          font-size: 1.05rem; line-height: 1.85; color: var(--mid);
          margin-bottom: 24px;
        }
        .aw-content__para:last-child { margin-bottom: 0; }
        .aw-content__h2 {
          font-family: var(--ff-display); font-size: 1.5rem; font-weight: 800;
          color: var(--charcoal); margin: 36px 0 14px;
          padding-bottom: 10px; border-bottom: 2px solid var(--green-100);
        }
        .aw-content__h3 {
          font-family: var(--ff-display); font-size: 1.2rem; font-weight: 700;
          color: var(--charcoal); margin: 28px 0 10px;
        }
        .aw-content__list {
          list-style: none; padding: 0; margin: 0 0 24px;
          display: flex; flex-direction: column; gap: 10px;
        }
        .aw-content__list li {
          display: flex; align-items: flex-start; gap: 10px;
          font-size: 1.02rem; line-height: 1.7; color: var(--mid);
        }
        .aw-content__list li::before {
          content: ''; flex-shrink: 0; margin-top: 10px;
          width: 7px; height: 7px; border-radius: 50%;
          background: var(--green-500);
        }

        /* No content placeholder */
        .aw-no-content {
          padding: 60px 32px; text-align: center; color: var(--muted);
          display: flex; flex-direction: column; align-items: center; gap: 10px;
        }

        /* ── Author card ── */
        .aw-author-card {
          display: flex; align-items: center; gap: 16px;
          margin: 0 32px 32px; padding: 20px 24px;
          background: var(--green-50); border: 1.5px solid var(--green-200);
          border-radius: var(--radius-lg);
        }
        .aw-author-card__avatar {
          width: 52px; height: 52px; border-radius: 50%;
          background: var(--green-600); color: white;
          display: flex; align-items: center; justify-content: center;
          font-size: 1.3rem; font-weight: 700; flex-shrink: 0;
        }
        .aw-author-card__label {
          font-size: .72rem; text-transform: uppercase; letter-spacing: .06em;
          color: var(--green-700); font-weight: 600; margin-bottom: 3px;
        }
        .aw-author-card__name { font-weight: 700; color: var(--charcoal); font-size: .97rem; }
        .aw-author-card__email { font-size: .8rem; color: var(--muted); margin-top: 2px; }

        /* ── Bottom nav ── */
        .aw-bottom-nav {
          padding: 20px 32px; border-top: 1px solid var(--border);
          display: flex; justify-content: flex-start;
        }

        /* ── Sidebar ── */
        .aw-sidebar { display: flex; flex-direction: column; gap: 16px; }
        .aw-sidebar-title {
          font-size: .72rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: .08em; color: var(--muted); margin-bottom: 12px;
        }

        /* TOC */
        .aw-toc {
          background: white; border-radius: var(--radius-lg); padding: 20px;
          border: 1.5px solid var(--border);
        }
        .aw-toc__list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
        .aw-toc__item {
          display: flex; align-items: center; gap: 8px;
          font-size: .86rem; color: var(--mid); cursor: default; line-height: 1.4;
        }
        .aw-toc__item--sub { padding-left: 16px; color: var(--muted); font-size: .82rem; }
        .aw-toc__dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--green-400); flex-shrink: 0;
        }
        .aw-toc__item--sub .aw-toc__dot { background: var(--green-200); width: 5px; height: 5px; }

        /* Quick facts */
        .aw-quick-facts {
          background: white; border-radius: var(--radius-lg); padding: 20px;
          border: 1.5px solid var(--border);
        }
        .aw-fact-row {
          display: flex; justify-content: space-between; align-items: center;
          padding: 8px 0; border-bottom: 1px solid var(--border);
          font-size: .84rem;
        }
        .aw-fact-row:last-child { border-bottom: none; padding-bottom: 0; }
        .aw-fact-row__label { color: var(--muted); }
        .aw-fact-row__val { font-weight: 600; color: var(--charcoal); text-align: right; }

        /* Related posts */
        .aw-related {
          background: white; border-radius: var(--radius-lg); padding: 20px;
          border: 1.5px solid var(--border);
        }
        .aw-related-list { display: flex; flex-direction: column; gap: 10px; }
        .aw-related-card {
          display: flex; align-items: center; gap: 10px;
          padding: 10px; border-radius: var(--radius-md);
          border: 1.5px solid var(--border); transition: all var(--transition);
          text-decoration: none; color: inherit;
        }
        .aw-related-card:hover {
          border-color: var(--green-300); background: var(--green-50);
          transform: translateX(3px);
        }
        .aw-related-thumb {
          width: 44px; height: 44px; border-radius: 8px; flex-shrink: 0;
          background: var(--green-100); color: var(--green-400);
          display: flex; align-items: center; justify-content: center;
          overflow: hidden;
        }
        .aw-related-thumb img { width: 100%; height: 100%; object-fit: cover; }
        .aw-related-info { flex: 1; min-width: 0; }
        .aw-related-name {
          font-size: .84rem; font-weight: 600; color: var(--charcoal);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .aw-related-by { font-size: .74rem; color: var(--muted); margin-top: 2px; }

        @media (max-width: 900px) {
          .aw-body { grid-template-columns: 1fr; }
          .aw-sidebar { order: -1; display: grid; grid-template-columns: repeat(2, 1fr); }
          .aw-related { grid-column: 1 / -1; }
        }
        @media (max-width: 600px) {
          .aw-content { padding: 28px 20px; }
          .aw-toolbar { padding: 14px 20px; }
          .aw-author-card { margin: 0 20px 24px; }
          .aw-bottom-nav { padding: 16px 20px; }
          .aw-hero__title { font-size: 1.7rem; }
          .aw-sidebar { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}