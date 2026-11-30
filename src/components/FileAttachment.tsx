import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type { StoredFile } from '../data/models'
import { canPreview, downloadFile, FileError, formatBytes, getFileBlob, isPdf, isPreviewableImage, openFileInNewTab } from '../services/files'

const ICONS: Record<string, string> = {
  doc: '📄', figma: '🎨', image: '🖼️', video: '🎬', zip: '📦', pdf: '📕',
}

function errorText(err: unknown) {
  return err instanceof FileError ? err.message : 'This file could not be opened.'
}

/** An object URL for the file's bytes, revoked when no longer needed. */
export function useFileUrl(file?: StoredFile) {
  const [state, setState] = useState<{ url?: string; error?: string; loading: boolean }>({ loading: !!file })
  useEffect(() => {
    if (!file) { setState({ loading: false }); return }
    let url: string | undefined
    let cancelled = false
    setState({ loading: true })
    getFileBlob(file)
      .then(blob => {
        if (cancelled) return
        url = URL.createObjectURL(new Blob([blob], { type: file.mime }))
        setState({ url, loading: false })
      })
      .catch(err => { if (!cancelled) setState({ error: errorText(err), loading: false }) })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [file?.id, file?.url, file?.mime])
  return state
}

// ─────────────────────────────────────────
// Preview modal (images and PDFs)
// ─────────────────────────────────────────

export function FilePreviewModal({ file, onClose }: { file: StoredFile; onClose: () => void }) {
  const { url, error, loading } = useFileUrl(file)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const run = (fn: () => Promise<void>) => { setActionError(null); fn().catch(err => setActionError(errorText(err))) }
  const btn: CSSProperties = { padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-primary)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }

  // Rendered on <body> so page containers (animations/transforms) can't clip or shift it.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview of ${file.name}`}
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(10,14,22,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{ width: 'min(960px, 100%)', maxHeight: '100%', display: 'flex', flexDirection: 'column', background: 'var(--surface)', borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.35)' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderBottom: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatBytes(file.size)}</div>
          </div>
          <button type="button" style={btn} onClick={() => run(() => openFileInNewTab(file))}>Open in new tab</button>
          <button type="button" style={btn} onClick={() => run(() => downloadFile(file))}>Download</button>
          <button type="button" aria-label="Close preview" style={{ ...btn, padding: '7px 10px' }} onClick={onClose}>✕</button>
        </div>
        {actionError && <div style={{ padding: '8px 14px', fontSize: 12, color: 'var(--error)' }}>{actionError}</div>}
        <div style={{ flex: 1, minHeight: 0, background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'auto' }}>
          {loading && <div style={{ padding: 40, fontSize: 13, color: 'var(--text-muted)' }}>Loading…</div>}
          {error && <div style={{ padding: 40, fontSize: 13, color: 'var(--error)' }}>{error}</div>}
          {url && isPreviewableImage(file.mime) && (
            <img src={url} alt={file.name} style={{ maxWidth: '100%', maxHeight: 'calc(100vh - 140px)', objectFit: 'contain', display: 'block' }} />
          )}
          {url && isPdf(file.mime) && (
            <iframe src={url} title={file.name} style={{ width: '100%', height: 'calc(100vh - 140px)', border: 'none', background: '#fff' }} />
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

// ─────────────────────────────────────────
// Attachment (chip / inline image)
// ─────────────────────────────────────────

interface AttachmentProps {
  /** The uploaded file. Without it, the item is a sample with no bytes and is shown as unavailable. */
  file?: StoredFile
  name: string
  /** Human-readable size shown under the name. */
  size?: string
  /** Icon key: doc | figma | image | video | zip | pdf */
  type?: string
  /** Show images as an inline thumbnail instead of a chip (chat messages). */
  inlineImage?: boolean
  /** Visual tone inside a coloured (own) chat bubble. */
  tone?: 'default' | 'mine'
  style?: CSSProperties
}

/**
 * Every file the app displays goes through this component, so they all behave
 * the same: images and PDFs open in a preview, other files download.
 */
export default function FileAttachment({ file, name, size, type, inlineImage = false, tone = 'default', style }: AttachmentProps) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const showThumb = inlineImage && !!file && isPreviewableImage(file.mime)
  const thumb = useFileUrl(showThumb ? file : undefined)

  const activate = () => {
    setError(null)
    if (!file) {
      setError(`“${name}” can't be opened: no file was uploaded for it (sample data).`)
      return
    }
    if (canPreview(file.mime)) setPreviewOpen(true)
    else downloadFile(file).catch(err => setError(errorText(err)))
  }

  const preview = previewOpen && file ? <FilePreviewModal file={file} onClose={() => setPreviewOpen(false)} /> : null

  if (showThumb) {
    return (
      <div style={{ marginTop: 6, ...style }}>
        <button
          type="button"
          onClick={activate}
          title={`Open ${name}`}
          aria-label={`Open image ${name}`}
          style={{ display: 'block', padding: 0, border: '1px solid var(--border-subtle)', borderRadius: 10, overflow: 'hidden', cursor: 'zoom-in', background: 'var(--surface-alt)', maxWidth: 280 }}
        >
          {thumb.url
            ? <img src={thumb.url} alt={name} style={{ display: 'block', maxWidth: 280, maxHeight: 220, objectFit: 'cover' }} />
            : <div style={{ width: 220, height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: thumb.error ? 'var(--error)' : 'var(--text-muted)', padding: 10, textAlign: 'center' }}>{thumb.error ?? 'Loading image…'}</div>}
        </button>
        {preview}
      </div>
    )
  }

  const mine = tone === 'mine'
  const chipStyle: CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 6, padding: '7px 12px', textAlign: 'left',
    background: mine ? 'rgba(66,116,217,0.15)' : 'var(--surface-alt)',
    border: `1.5px solid ${mine ? 'rgba(66,116,217,0.3)' : 'var(--border)'}`,
    borderRadius: 8, fontSize: 12.5, maxWidth: '100%', font: 'inherit', ...style,
  }
  const body = (
    <>
      <span style={{ fontSize: 16 }}>{ICONS[type ?? ''] || '📎'}</span>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
        <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>
          {file ? (size ?? formatBytes(file.size)) : `${size ? `${size} · ` : ''}Sample — no file uploaded`}
        </span>
      </span>
      {file && (
        <span style={{ marginLeft: 8, color: 'var(--brand-blue)', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>
          {canPreview(file.mime) ? 'Open' : 'Download'}
        </span>
      )}
    </>
  )

  return (
    <div style={{ display: 'inline-block', maxWidth: '100%' }}>
      {file ? (
        <button type="button" onClick={activate} title={canPreview(file.mime) ? `Open ${name}` : `Download ${name}`} style={{ ...chipStyle, cursor: 'pointer' }}>
          {body}
        </button>
      ) : (
        // Still clickable, so every displayed file responds; it explains why it can't be opened.
        <button type="button" onClick={activate} title="This is sample data; no file was uploaded." style={{ ...chipStyle, opacity: 0.75, cursor: 'pointer' }}>
          {body}
        </button>
      )}
      {error && <div role="alert" style={{ fontSize: 11.5, color: 'var(--error)', marginTop: 4 }}>{error}</div>}
      {preview}
    </div>
  )
}
