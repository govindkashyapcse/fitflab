/**
 * FileUploader
 *
 * Handles the full 3-step S3 upload flow:
 *   1. POST /upload/get-presigned-url  → { presignedUrl, key }
 *   2. PUT presignedUrl (binary)       → upload directly to S3
 *   3. Call onUploaded(key)            → caller stores the key in DB
 *
 * Props:
 *   folder       — one of the allowed folder keys (e.g. "workout_thumbnail")
 *   accept       — MIME string e.g. "image/*" | "video/*" | "image/*,video/*"
 *   label        — field label text
 *   currentUrl   — existing URL/key to show as preview
 *   onUploaded   — (key: string) => void — called when S3 key is ready
 *   maxMB        — optional max file size in MB (default 50)
 */

import { useState, useRef, useCallback } from 'react';
import { Upload, X, CheckCircle, AlertCircle, Film, Image, Loader } from 'lucide-react';
import { getPresignedUrl } from '../api/api';
import { mediaUrl } from '../utils/mediaUrl';

const FOLDER_LABELS = {
  workout_thumbnail:  'Workout Thumbnail',
  workout_video:      'Workout Video',
  food_thumbnail:     'Food Thumbnail',
  session_thumbnail:  'Session Thumbnail',
  awareness_thumbnail:'Awareness Thumbnail',
  avatar:             'Profile Avatar',
};

export default function FileUploader({
  folder = 'workout_thumbnail',
  accept = 'image/*',
  label,
  currentUrl = '',
  onUploaded,
  maxMB = 50,
}) {
  const resolvedCurrent = mediaUrl(currentUrl);
  const [file, setFile]         = useState(null);
  const [preview, setPreview]   = useState(resolvedCurrent || '');
  const [progress, setProgress] = useState(0);           // 0-100
  const [status, setStatus]     = useState('idle');      // idle | uploading | success | error
  const [errorMsg, setErrorMsg] = useState('');
  const [dragging, setDragging] = useState(false);
  const inputRef                = useRef(null);
  const xhrRef                  = useRef(null);

  const isVideo = accept.includes('video');
  const displayLabel = label || FOLDER_LABELS[folder] || 'File';
  const maxBytes = maxMB * 1024 * 1024;

  /* ── validate + stage file ── */
  const stageFile = useCallback((f) => {
    if (!f) return;
    setErrorMsg('');
    setStatus('idle');
    setProgress(0);

    if (f.size > maxBytes) {
      setErrorMsg(`File exceeds ${maxMB} MB limit.`);
      setStatus('error');
      return;
    }

    // Quick MIME check
    const okMime = accept.split(',').some(a => {
      const [type, sub] = a.trim().split('/');
      if (sub === '*') return f.type.startsWith(type);
      return f.type === a.trim();
    });
    if (!okMime) {
      setErrorMsg(`Invalid file type. Accepted: ${accept}`);
      setStatus('error');
      return;
    }

    setFile(f);
    const url = URL.createObjectURL(f);
    setPreview(url);
  }, [accept, maxBytes, maxMB]);

  /* ── drag handlers ── */
  const onDragOver  = e => { e.preventDefault(); setDragging(true); };
  const onDragLeave = e => { e.preventDefault(); setDragging(false); };
  const onDrop      = e => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) stageFile(f);
  };
  const onInputChange = e => stageFile(e.target.files?.[0]);

  /* ── upload ── */
  const handleUpload = async () => {
    if (!file) return;
    setStatus('uploading');
    setProgress(0);
    setErrorMsg('');

    try {
      // Step 1: get presigned URL
      const { data } = await getPresignedUrl({
        folder,
        fileName: file.name,
        fileType: file.type,
      });
      const { presignedUrl, key } = data.data || data;

      // Step 2: XHR PUT to S3 with progress
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;

        xhr.upload.addEventListener('progress', e => {
          if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
        });
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error(`S3 responded with ${xhr.status}`));
        });
        xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
        xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

        xhr.open('PUT', presignedUrl);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.send(file);
      });

      setProgress(100);
      setStatus('success');
      // Step 3: hand the key back to the parent
      onUploaded?.(key);
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message || 'Upload failed. Please try again.');
    }
  };

  /* ── cancel in-flight ── */
  const handleCancel = () => {
    xhrRef.current?.abort();
    setStatus('idle');
    setProgress(0);
  };

  /* ── clear ── */
  const handleClear = () => {
    if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(resolvedCurrent || '');
    setStatus('idle');
    setProgress(0);
    setErrorMsg('');
    if (inputRef.current) inputRef.current.value = '';
    onUploaded?.('');
  };

  const formatBytes = b => b < 1024 * 1024
    ? `${(b / 1024).toFixed(1)} KB`
    : `${(b / (1024 * 1024)).toFixed(1)} MB`;

  const hasPreview = !!preview;
  const isImg = hasPreview && !isVideo && (preview.startsWith('blob:') || preview.startsWith('http'));
  const isVid = hasPreview && isVideo  && (preview.startsWith('blob:') || preview.startsWith('http'));

  return (
    <div className="fu-root" >
      <div className="fu-label">
        {isVideo ? <Film size={14} /> : <Image size={14} />}
        {displayLabel}
        <span className="fu-label-hint">Max {maxMB} MB</span>
      </div>

      {/* Drop zone */}
      <div
        className={`fu-zone${dragging ? ' fu-zone--drag' : ''}${status === 'error' ? ' fu-zone--err' : ''}${status === 'success' ? ' fu-zone--ok' : ''}`}
        onClick={() => status !== 'uploading' && inputRef.current?.click()}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          style={{ display: 'none' }}
          onChange={onInputChange}
        />

        {/* Preview panel */}
        {preview && (
          <div className="fu-preview" onClick={e => e.stopPropagation()}>
            {isVid ? (
              <video
                src={preview}
                className="fu-preview__media"
                controls
                muted
                playsInline
              />
            ) : isImg ? (
              <img src={preview} alt="preview" className="fu-preview__media" />
            ) : null}
            {status !== 'uploading' && (
              <button className="fu-preview__clear" onClick={e => { e.stopPropagation(); handleClear(); }} title="Remove">
                <X size={14} />
              </button>
            )}
          </div>
        )}

        {/* Placeholder */}
        {!preview && (
          <div className="fu-placeholder">
            <div className={`fu-placeholder__icon${dragging ? ' fu-placeholder__icon--drag' : ''}`}>
              <Upload size={24} />
            </div>
            <p className="fu-placeholder__main">
              {dragging ? 'Drop it here!' : 'Drag & drop or click to browse'}
            </p>
            <p className="fu-placeholder__sub">
              {accept.replace(/\*/g, 'any').replace(/,/g, ' ·')} · up to {maxMB} MB
            </p>
          </div>
        )}
      </div>

      {/* File info row */}
      {file && status !== 'success' && (
        <div className="fu-fileinfo">
          <div className="fu-fileinfo__name">{file.name}</div>
          <div className="fu-fileinfo__size">{formatBytes(file.size)}</div>
        </div>
      )}

      {/* Progress bar */}
      {status === 'uploading' && (
        <div className="fu-progress-wrap">
          <div className="fu-progress-bar" style={{ width: `${progress}%` }} />
          <div className="fu-progress-label">
            <Loader size={12} className="fu-spin" />
            Uploading… {progress}%
          </div>
        </div>
      )}

      {/* Status messages */}
      {status === 'success' && (
        <div className="fu-msg fu-msg--ok">
          <CheckCircle size={15} /> File uploaded successfully!
        </div>
      )}
      {status === 'error' && (
        <div className="fu-msg fu-msg--err">
          <AlertCircle size={15} /> {errorMsg}
        </div>
      )}

      {/* Action buttons */}
      <div className="fu-actions">
        {file && status === 'idle' && (
          <button className="btn btn--primary btn--sm" onClick={handleUpload}>
            <Upload size={14} /> Upload to S3
          </button>
        )}
        {status === 'uploading' && (
          <button className="btn btn--ghost btn--sm" onClick={handleCancel}>
            <X size={14} /> Cancel
          </button>
        )}
        {status === 'error' && file && (
          <button className="btn btn--primary btn--sm" onClick={handleUpload}>
            Retry Upload
          </button>
        )}
        {status === 'success' && (
          <button className="btn btn--ghost btn--sm" onClick={handleClear}>
            Replace file
          </button>
        )}
        {status === 'idle' && !file && preview && (
          <button className="btn btn--ghost btn--sm" onClick={handleClear}
            style={{ color: '#dc2626', borderColor: '#fecaca' }}>
            <X size={14} /> Remove
          </button>
        )}
      </div>

      <style>{`
        .fu-root { display: flex; flex-direction: column; gap: 10px; }

        .fu-label {
          display: flex; align-items: center; gap: 6px;
          font-size: .84rem; font-weight: 600; color: var(--mid);
        }
        .fu-label-hint {
          margin-left: auto; font-size: .75rem; font-weight: 400;
          color: var(--muted); background: var(--stone);
          padding: 2px 8px; border-radius: 100px;
        }

        .fu-zone {
          border: 2px dashed var(--border); border-radius: var(--radius-lg);
          background: var(--stone); cursor: pointer; overflow: hidden;
          transition: all var(--transition); min-height: 140px;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          position: relative;
        }
        .fu-zone:hover, .fu-zone--drag {
          border-color: var(--green-400); background: var(--green-50);
        }
        .fu-zone--err { border-color: #fca5a5; background: #fef2f2; }
        .fu-zone--ok  { border-color: var(--green-300); background: var(--green-50); border-style: solid; }

        /* Preview */
        .fu-preview {
          width: 100%; position: relative;
          max-height: 260px; overflow: hidden;
          display: flex; align-items: center; justify-content: center;
          background: var(--charcoal);
        }
        .fu-preview__media {
          width: 100%; max-height: 260px; object-fit: contain;
          display: block;
        }
        .fu-preview__clear {
          position: absolute; top: 10px; right: 10px;
          width: 28px; height: 28px; border-radius: 50%;
          background: rgba(0,0,0,.55); color: white;
          display: flex; align-items: center; justify-content: center;
          border: none; cursor: pointer;
          transition: background var(--transition);
        }
        .fu-preview__clear:hover { background: rgba(220,38,38,.8); }

        /* Placeholder */
        .fu-placeholder { text-align: center; padding: 36px 20px; pointer-events: none; }
        .fu-placeholder__icon {
          width: 56px; height: 56px; border-radius: var(--radius-md);
          background: var(--green-100); color: var(--green-600);
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 14px; transition: all var(--transition);
        }
        .fu-placeholder__icon--drag {
          background: var(--green-200); transform: scale(1.1);
        }
        .fu-placeholder__main {
          font-weight: 600; font-size: .92rem; color: var(--charcoal); margin-bottom: 4px;
        }
        .fu-placeholder__sub { font-size: .78rem; color: var(--muted); }

        /* File info */
        .fu-fileinfo {
          display: flex; align-items: center; justify-content: space-between;
          background: white; border: 1.5px solid var(--border);
          padding: 8px 14px; border-radius: var(--radius-sm); font-size: .84rem;
        }
        .fu-fileinfo__name {
          color: var(--charcoal); font-weight: 500;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 70%;
        }
        .fu-fileinfo__size { color: var(--muted); font-family: var(--ff-mono); font-size: .78rem; }

        /* Progress */
        .fu-progress-wrap {
          background: var(--green-50); border-radius: var(--radius-sm);
          overflow: hidden; border: 1px solid var(--green-200); position: relative;
          height: 28px; display: flex; align-items: center;
        }
        .fu-progress-bar {
          position: absolute; left: 0; top: 0; bottom: 0;
          background: linear-gradient(90deg, var(--green-400), var(--green-500));
          transition: width .2s ease; border-radius: var(--radius-sm);
        }
        .fu-progress-label {
          position: relative; z-index: 1; display: flex; align-items: center;
          gap: 6px; padding: 0 12px; font-size: .8rem; font-weight: 600;
          color: var(--green-800);
        }
        .fu-spin { animation: spin-slow .8s linear infinite; }

        /* Status messages */
        .fu-msg {
          display: flex; align-items: center; gap: 8px;
          padding: 9px 14px; border-radius: var(--radius-sm);
          font-size: .86rem; font-weight: 500;
        }
        .fu-msg--ok  { background: var(--green-50); color: var(--green-700); border: 1px solid var(--green-200); }
        .fu-msg--err { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }

        /* Actions */
        .fu-actions { display: flex; gap: 8px; }
      `}</style>
    </div>
  );
}
