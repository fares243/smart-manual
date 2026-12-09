import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/* -------------------------------------------------------------------------- */
/* cn — class merge helper                                                    */
/* -------------------------------------------------------------------------- */
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

/* -------------------------------------------------------------------------- */
/* date / time formatting                                                      */
/* -------------------------------------------------------------------------- */
export function formatDate(date, opts = {}) {
  if (!date) return ''
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) return ''
  const defaults = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }
  return new Intl.DateTimeFormat('en-US', { ...defaults, ...opts }).format(d)
}

export function formatRelative(date) {
  if (!date) return ''
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) return ''
  const diff = Date.now() - d.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'} ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return formatDate(d)
}

/* duration in minutes -> "1h 23m" / "5m" */
export function formatDuration(minutes) {
  if (minutes == null || isNaN(minutes)) return '—'
  const m = Math.round(minutes)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r === 0 ? `${h}h` : `${h}h ${r}m`
}

/* -------------------------------------------------------------------------- */
/* initials from a name                                                       */
/* -------------------------------------------------------------------------- */
export function initials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/* -------------------------------------------------------------------------- */
/* percentage helpers                                                          */
/* -------------------------------------------------------------------------- */
export function pct(value, total) {
  if (!total) return 0
  return Math.round((value / total) * 100)
}

export function clamp(value, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value))
}

/* -------------------------------------------------------------------------- */
/* misc                                                                        */
/* -------------------------------------------------------------------------- */
export function getInitials(name) {
  return initials(name)
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

export function debounce(fn, wait = 250) {
  let t
  return (...args) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...args), wait)
  }
}

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}