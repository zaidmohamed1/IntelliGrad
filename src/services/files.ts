/**
 * File uploads (chat attachments, chat images, task deliverables).
 *
 * With VITE_API_URL set, files go to the backend:
 *   POST {API}/files   multipart/form-data, field "file"   → { id, url, name?, mime?, size? }
 *   GET  {url}         the file bytes (sent with the session cookie)
 * The backend must check that the signed-in user may read the file (a member
 * or supervisor of the team / a participant of the private chat).
 *
 * Without VITE_API_URL (demo mode), the bytes are stored in this browser's
 * IndexedDB and the app's data only keeps a small reference (StoredFile).
 * That way files survive a refresh without filling localStorage.
 */
import type { StoredFile } from '../data/models'
import { apiBase } from './authApi'

export const MAX_FILE_BYTES = 10 * 1024 * 1024

/** Types the app previews inline / in a new tab. Anything else is downloaded. */
const PREVIEWABLE_IMAGES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/bmp']

export class FileError extends Error {}

// ─────────────────────────────────────────
// Type helpers
// ─────────────────────────────────────────

const EXT_MIME: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp',
  pdf: 'application/pdf', zip: 'application/zip', txt: 'text/plain', csv: 'text/csv',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  mp4: 'video/mp4', mov: 'video/quicktime',
}

export function mimeOf(file: { name: string; type?: string }): string {
  if (file.type) return file.type
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return EXT_MIME[ext] ?? 'application/octet-stream'
}

export function isPreviewableImage(mime: string) {
  return PREVIEWABLE_IMAGES.includes(mime)
}

export function isPdf(mime: string) {
  return mime === 'application/pdf'
}

/** Images and PDFs open in the viewer; everything else downloads. */
export function canPreview(mime: string) {
  return isPreviewableImage(mime) || isPdf(mime)
}

/** The attachment `type` the chat UIs use for their icons. */
export function attachmentType(file: { name: string; type?: string }): 'doc' | 'figma' | 'image' | 'video' | 'zip' | 'pdf' {
  const mime = mimeOf(file)
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  if (isPdf(mime)) return 'pdf'
  if (ext === 'zip' || mime === 'application/zip') return 'zip'
  if (ext === 'fig') return 'figma'
  return 'doc'
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// ─────────────────────────────────────────
// IndexedDB (demo storage)
// ─────────────────────────────────────────

const DB_NAME = 'ig-files'
const STORE = 'files'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idb<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    tx.oncomplete = () => { db.close(); resolve(req.result) }
    tx.onerror = () => { db.close(); reject(tx.error) }
  })
}

/** Removes every locally stored file (called on sign-out, with the rest of the demo data). */
export async function clearLocalFiles() {
  try { await idb('readwrite', s => s.clear()) } catch { /* storage unavailable */ }
}

// ─────────────────────────────────────────
// Public API
// ─────────────────────────────────────────

/** Upload one file and get the reference to store in a message / task. */
export async function uploadFile(file: File): Promise<StoredFile> {
  if (file.size === 0) throw new FileError(`“${file.name}” is empty.`)
  if (file.size > MAX_FILE_BYTES) throw new FileError(`“${file.name}” is larger than ${formatBytes(MAX_FILE_BYTES)}.`)
  const mime = mimeOf(file)

  const base = apiBase()
  if (base) {
    const body = new FormData()
    body.append('file', file)
    let res: Response
    try {
      res = await fetch(`${base}/files`, { method: 'POST', body, credentials: 'include' })
    } catch {
      throw new FileError('Unable to reach the server. Check your connection and try again.')
    }
    if (!res.ok) throw new FileError(`Upload of “${file.name}” failed (${res.status}).`)
    const data = await res.json() as Partial<StoredFile> & { id: string; url: string }
    const url = new URL(data.url, `${base}/`).toString()
    return { id: data.id, url, name: data.name ?? file.name, mime: data.mime ?? mime, size: data.size ?? file.size }
  }

  const id = `file-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  try {
    await idb('readwrite', s => s.put(new Blob([file], { type: mime }), id))
  } catch {
    throw new FileError('This browser could not save the file (storage is full or blocked).')
  }
  return { id, name: file.name, mime, size: file.size }
}

/** The file's bytes, from the backend (with the session cookie) or IndexedDB. */
export async function getFileBlob(file: StoredFile): Promise<Blob> {
  if (file.url) {
    let res: Response
    try {
      res = await fetch(file.url, { credentials: 'include' })
    } catch {
      throw new FileError('Unable to reach the server to open this file.')
    }
    if (res.status === 401 || res.status === 403) throw new FileError('You do not have access to this file.')
    if (!res.ok) throw new FileError('This file could not be found.')
    return res.blob()
  }
  const blob = await idb<Blob | undefined>('readonly', s => s.get(file.id) as IDBRequest<Blob | undefined>).catch(() => undefined)
  if (!blob) throw new FileError('This file is not available on this device.')
  return blob
}

/** Save the file to the user's computer. */
export async function downloadFile(file: StoredFile) {
  const blob = await getFileBlob(file)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/**
 * Open an image or PDF in a new browser tab. Only safe, previewable types are
 * opened (never HTML/SVG, which could run scripts); others are downloaded.
 */
export async function openFileInNewTab(file: StoredFile) {
  if (!canPreview(file.mime)) return downloadFile(file)
  const tab = window.open('', '_blank')
  try {
    const blob = await getFileBlob(file)
    const url = URL.createObjectURL(new Blob([blob], { type: file.mime }))
    if (tab) tab.location.href = url
    else window.location.assign(url)
    setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000)
  } catch (err) {
    tab?.close()
    throw err
  }
}
