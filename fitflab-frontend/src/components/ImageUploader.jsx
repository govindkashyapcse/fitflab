/**
 * ImageUploader
 *
 * Lightweight image-only uploader for thumbnails.
 * Handles the full S3 presigned URL flow:
 *   1. POST /upload/get-presigned-url
 *   2. PUT presignedUrl (binary)
 *   3. onUploaded(key) — parent stores the S3 key
 *
 * Props:
 *   folder      — S3 folder key e.g. "session_thumbnail" | "food_thumbnail" | "workout_thumbnail"
 *   label       — field label shown above the zone
 *   hint        — small text shown inside empty zone e.g. "Recommended: 800×600px"
 *   currentUrl  — existing S3 key or full URL to pre-fill preview
 *   onUploaded  — (key: string) => void
 *   maxMB       — max file size in MB (default 8)
 *   aspectHint  — optional aspect ratio label e.g. "4:3" | "1:1" | "16:9"
 */

import { useState, useRef, useCallback } from 'react';
import { Upload, X, CheckCircle, AlertCircle, ImageIcon, Loader2 } from 'lucide-react';
import { getPresignedUrl } from '../api/api';
import { mediaUrl } from '../utils/mediaUrl';
import axios from 'axios';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ACCEPTED_EXT = '.jpg, .jpeg, .png, .webp, .gif';

export default function ImageUploader({
  folder = 'session_thumbnail',
  label = 'Thumbnail Image',
  hint = 'JPG, PNG or WebP',
  currentUrl = '',
  onUploaded,
  maxMB = 8,
  aspectHint = '',
}) {
  const resolved = mediaUrl(currentUrl);

  const [preview, setPreview]   = useState(resolved || '');
  const [file, setFile]         = useState(null);
  const [status, setStatus]     = useState('idle');   // idle | uploading | done | error
  const [progress, setProgress] = useState(0);
  const [error, setError]       = useState('');
  const [dragging, setDragging] = useState(false);
  const [dimensions, setDimensions] = useState(null); // { w, h }

  const inputRef = useRef(null);
  const controllerRef   = useRef(null);
  const maxBytes = maxMB * 1024 * 1024;

  /* ── validate & stage ── */
  const stage = useCallback((f) => {
    if (!f) return;
    setError('');

    if (!ACCEPTED.includes(f.type)) {
      setError(`Unsupported format. Use ${ACCEPTED_EXT}.`);
      return;
    }
    if (f.size > maxBytes) {
      setError(`Image must be under ${maxMB} MB. This file is ${(f.size / 1024 / 1024).toFixed(1)} MB.`);
      return;
    }

    const objectUrl = URL.createObjectURL(f);

    // Read natural dimensions
    const img = new Image();
    img.onload = () => {
      setDimensions({ w: img.naturalWidth, h: img.naturalHeight });
      URL.revokeObjectURL(img.src);
    };
    img.src = objectUrl;

    setFile(f);
    setPreview(objectUrl);
    setStatus('idle');
    setProgress(0);
  }, [maxBytes, maxMB]);

  /* ── drag handlers ── */
  const onDragOver  = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = (e) => { e.preventDefault(); setDragging(false); };
  const onDrop      = (e) => {
    e.preventDefault();
    setDragging(false);
    stage(e.dataTransfer.files?.[0]);
  };
  const onPick = (e) => stage(e.target.files?.[0]);

  /* ── upload ── */
  const upload = async () => {
    if (!file) return;
    setStatus('uploading');
    setProgress(0);
    setError('');

    try {
      const { data } = await getPresignedUrl({
        folder,
        fileName: file.name,
        fileType: file.type,
      });

      const { presignedUrl, key } = data.data ?? data;

      controllerRef.current = new AbortController();
        
      axios.put(presignedUrl, file, {
      headers: {
        "Content-Type": file.type,
      },
      signal: controllerRef.signal,
      onUploadProgress: (e) => {
        if (e.total) {
          setProgress(Math.round((e.loaded * 100) / e.total));
        }},
      });

      setProgress(100);
      setStatus('done');
      onUploaded?.(key);
    } catch (err) {
      setStatus('error');
      if (axios.isCancel(err)) {
        setError('Cancelled');
      } else if (err.response) {
        setError(`S3 ${err.response.status}`);
      } else {
        setError(err.message || 'Upload failed — please try again.');
      }
    }
  };

  const cancel = () => {
    controllerRef.current?.abort();
    setStatus('idle');
    setProgress(0);
  };

  const clear = () => {
    if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(resolved || '');
    setStatus('idle');
    setProgress(0);
    setError('');
    setDimensions(null);
    if (inputRef.current) inputRef.current.value = '';
    onUploaded?.('');
  };

  const hasPreview = !!preview;
  const isUploading = status === 'uploading';

  return (
    <div className="iu-root">
      {/* Label */}
      <div className="iu-label-row">
        <label className="iu-label">
          <ImageIcon size={13} />
          {label}
        </label>
        <span className="iu-hint-pill">
          {aspectHint && <>{aspectHint} &nbsp;·&nbsp;</>}
          max {maxMB} MB
        </span>
      </div>

      {/* Drop zone */}
      <div
        className={[
          'iu-zone',
          dragging     ? 'iu-zone--drag'  : '',
          hasPreview   ? 'iu-zone--filled' : '',
          status === 'error' ? 'iu-zone--err' : '',
          status === 'done'  ? 'iu-zone--ok'  : '',
        ].join(' ')}
        onClick={() => !isUploading && inputRef.current?.click()}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        aria-label="Click or drag image here"
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(',')}
          style={{ display: 'none' }}
          onChange={onPick}
        />

        {/* Preview */}
        {hasPreview ? (
          <div className="iu-preview-wrap">
            <img
              src={preview}
              alt="Preview"
              className="iu-preview-img"
            />

            {/* Overlay on hover / uploading */}
            <div className={`iu-preview-overlay${isUploading ? ' iu-preview-overlay--visible' : ''}`}>
              {isUploading ? (
                <div className="iu-uploading-ring">
                  <svg viewBox="0 0 40 40" className="iu-ring-svg">
                    <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="3"/>
                    <circle cx="20" cy="20" r="16" fill="none" stroke="white" strokeWidth="3"
                      strokeDasharray={`${progress} 100`}
                      strokeLinecap="round"
                      style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }}
                    />
                  </svg>
                  <span className="iu-pct">{progress}%</span>
                </div>
              ) : (
                <div className="iu-preview-actions">
                  <button
                    className="iu-preview-action-btn"
                    onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
                    title="Change image"
                  >
                    <Upload size={14} /> Change
                  </button>
                  <button
                    className="iu-preview-action-btn iu-preview-action-btn--danger"
                    onClick={(e) => { e.stopPropagation(); clear(); }}
                    title="Remove image"
                  >
                    <X size={14} /> Remove
                  </button>
                </div>
              )}
            </div>

            {/* Done badge */}
            {status === 'done' && (
              <div className="iu-done-badge">
                <CheckCircle size={12} /> Uploaded
              </div>
            )}

            {/* Dimension chip */}
            {dimensions && (
              <div className="iu-dim-chip">
                {dimensions.w} × {dimensions.h}px
              </div>
            )}
          </div>
        ) : (
          /* Empty placeholder */
          <div className={`iu-placeholder${dragging ? ' iu-placeholder--drag' : ''}`}>
            <div className="iu-placeholder-icon">
              {dragging
                ? <span style={{ fontSize: 28 }}>🖼️</span>
                : <ImageIcon size={28} />
              }
            </div>
            <p className="iu-placeholder-main">
              {dragging ? 'Drop your image here' : 'Click or drag to upload'}
            </p>
            <p className="iu-placeholder-sub">
              {hint}
              {aspectHint && <> &nbsp;·&nbsp; <strong>{aspectHint}</strong> aspect</>}
            </p>
          </div>
        )}
      </div>

      {/* File meta row */}
      {file && status !== 'done' && (
        <div className="iu-meta-row">
          <span className="iu-meta-name">{file.name}</span>
          <span className="iu-meta-size">{(file.size / 1024).toFixed(0)} KB</span>
        </div>
      )}

      {/* Progress bar (linear, below zone) */}
      {isUploading && (
        <div className="iu-progress-track">
          <div className="iu-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* Status row */}
      <div className="iu-status-row">
        {status === 'done' && (
          <span className="iu-status iu-status--ok">
            <CheckCircle size={13} /> Image uploaded successfully
          </span>
        )}
        {status === 'error' && (
          <span className="iu-status iu-status--err">
            <AlertCircle size={13} /> {error}
          </span>
        )}
        {error && status === 'idle' && (
          <span className="iu-status iu-status--err">
            <AlertCircle size={13} /> {error}
          </span>
        )}

        {/* Action buttons */}
        <div className="iu-action-row">
          {file && status === 'idle' && (
            <button className="btn btn--primary btn--sm iu-upload-btn" onClick={upload}>
              <Upload size={13} /> Upload Image
            </button>
          )}
          {isUploading && (
            <button className="btn btn--ghost btn--sm" onClick={cancel}>
              <X size={13} /> Cancel
            </button>
          )}
          {status === 'error' && (
            <button className="btn btn--primary btn--sm iu-upload-btn" onClick={upload}>
              <Loader2 size={13} /> Retry
            </button>
          )}
          {status === 'done' && (
            <button className="btn btn--ghost btn--sm" onClick={clear}>
              Replace image
            </button>
          )}
        </div>
      </div>

      <style>{`
        .iu-root { display: flex; flex-direction: column; gap: 8px; }

        /* Label */
        .iu-label-row {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
        }
        .iu-label {
          display: flex; align-items: center; gap: 6px;
          font-size: .83rem; font-weight: 600; color: var(--mid);
        }
        .iu-hint-pill {
          font-size: .72rem; color: var(--muted);
          background: var(--stone); padding: 2px 9px; border-radius: 100px;
        }

        /* Zone */
        .iu-zone {
          border: 2px dashed var(--border);
          border-radius: var(--radius-lg);
          background: var(--stone);
          cursor: pointer; overflow: hidden;
          transition: all var(--transition);
          min-height: 160px;
          display: flex; align-items: center; justify-content: center;
          position: relative;
        }
        .iu-zone:hover   { border-color: var(--green-300); background: var(--green-50); }
        .iu-zone:focus   { outline: none; border-color: var(--green-400); box-shadow: 0 0 0 3px rgba(74,222,128,.15); }
        .iu-zone--drag   { border-color: var(--green-400); background: var(--green-50); border-style: solid; }
        .iu-zone--filled { border-style: solid; border-color: var(--border); background: transparent; cursor: default; min-height: unset; }
        .iu-zone--err    { border-color: #fca5a5; background: #fef2f2; }
        .iu-zone--ok     { border-color: var(--green-300); border-style: solid; }

        /* Preview */
        .iu-preview-wrap {
          position: relative; width: 100%;
        }
        .iu-preview-img {
          width: 100%; max-height: 280px;
          object-fit: cover; display: block;
          border-radius: calc(var(--radius-lg) - 2px);
        }
        .iu-preview-overlay {
          position: absolute; inset: 0;
          background: rgba(0,0,0,.45);
          border-radius: calc(var(--radius-lg) - 2px);
          display: flex; align-items: center; justify-content: center;
          opacity: 0; transition: opacity var(--transition);
        }
        .iu-zone:hover .iu-preview-overlay,
        .iu-preview-overlay--visible { opacity: 1; }
        .iu-preview-actions { display: flex; gap: 10px; }
        .iu-preview-action-btn {
          display: flex; align-items: center; gap: 5px;
          padding: 7px 14px; border-radius: 8px;
          background: rgba(255,255,255,.15); color: white;
          border: 1.5px solid rgba(255,255,255,.3);
          font-size: .84rem; font-weight: 600; cursor: pointer;
          backdrop-filter: blur(4px);
          transition: all var(--transition);
          font-family: var(--ff-body);
        }
        .iu-preview-action-btn:hover { background: rgba(255,255,255,.25); }
        .iu-preview-action-btn--danger:hover { background: rgba(220,38,38,.6); border-color: rgba(220,38,38,.4); }

        /* Uploading ring */
        .iu-uploading-ring { position: relative; width: 56px; height: 56px; }
        .iu-ring-svg {
          width: 56px; height: 56px; transform: rotate(-90deg);
        }
        .iu-ring-svg circle:last-child {
          transition: stroke-dasharray .2s ease;
          transform-origin: 50% 50%;
          transform: rotate(-90deg);
        }
        .iu-pct {
          position: absolute; inset: 0;
          display: flex; align-items: center; justify-content: center;
          color: white; font-size: .78rem; font-weight: 700;
          font-family: var(--ff-mono);
        }

        /* Badges on preview */
        .iu-done-badge {
          position: absolute; top: 10px; right: 10px;
          display: flex; align-items: center; gap: 4px;
          background: var(--green-600); color: white;
          padding: 4px 10px; border-radius: 100px;
          font-size: .72rem; font-weight: 700;
        }
        .iu-dim-chip {
          position: absolute; bottom: 10px; left: 10px;
          background: rgba(0,0,0,.55); color: rgba(255,255,255,.85);
          padding: 3px 9px; border-radius: 100px;
          font-size: .7rem; font-family: var(--ff-mono);
        }

        /* Placeholder */
        .iu-placeholder { text-align: center; padding: 32px 20px; pointer-events: none; }
        .iu-placeholder--drag .iu-placeholder-icon {
          transform: scale(1.1);
        }
        .iu-placeholder-icon {
          width: 56px; height: 56px; border-radius: var(--radius-md);
          background: var(--green-100); color: var(--green-600);
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 12px; transition: transform var(--transition);
        }
        .iu-placeholder-main {
          font-weight: 600; font-size: .9rem; color: var(--charcoal); margin-bottom: 4px;
        }
        .iu-placeholder-sub { font-size: .78rem; color: var(--muted); line-height: 1.5; }

        /* Meta row */
        .iu-meta-row {
          display: flex; justify-content: space-between; align-items: center;
          padding: 6px 12px; background: white;
          border: 1.5px solid var(--border); border-radius: var(--radius-sm);
          font-size: .82rem;
        }
        .iu-meta-name {
          color: var(--charcoal); font-weight: 500;
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 70%;
        }
        .iu-meta-size { color: var(--muted); font-family: var(--ff-mono); font-size: .76rem; }

        /* Progress */
        .iu-progress-track {
          height: 4px; background: var(--green-100); border-radius: 2px; overflow: hidden;
        }
        .iu-progress-fill {
          height: 100%; background: linear-gradient(90deg, var(--green-400), var(--green-600));
          border-radius: 2px; transition: width .2s ease;
        }

        /* Status */
        .iu-status-row {
          display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-height: 28px;
        }
        .iu-status {
          display: flex; align-items: center; gap: 5px;
          font-size: .82rem; font-weight: 500;
        }
        .iu-status--ok  { color: var(--green-700); }
        .iu-status--err { color: #dc2626; }
        .iu-action-row  { display: flex; gap: 8px; margin-left: auto; }
        .iu-upload-btn  { display: flex; align-items: center; gap: 5px; }
      `}</style>
    </div>
  );
}