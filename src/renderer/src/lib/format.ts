const day = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
const dayWithYear = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
})
const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' })
const date = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
})

const shortDate = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric' })

export const formatShortDate = (timestamp: number): string => shortDate.format(timestamp)

const clock = new Intl.DateTimeFormat('de-DE', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
})
const longDate = new Intl.DateTimeFormat('de-DE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric'
})
const relative = new Intl.RelativeTimeFormat('de-DE')

export const formatClock = (timestamp: number): string => clock.format(timestamp)
export const formatLongDate = (timestamp: number): string => longDate.format(timestamp)

/** How long ago something happened, such as "vor 12 Minuten". */
export function formatAgo(timestamp: number, now: number): string {
  const minutes = Math.floor((now - timestamp) / 60_000)
  if (minutes < 1) return 'gerade eben'
  if (minutes < 60) return relative.format(-minutes, 'minute')
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return relative.format(-hours, 'hour')
  return relative.format(-Math.floor(hours / 24), 'day')
}

export function greeting(hour: number): string {
  if (hour < 5 || hour >= 23) return 'Noch wach?'
  if (hour < 11) return 'Guten Morgen'
  return hour < 18 ? 'Guten Tag' : 'Guten Abend'
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** A long span in words, such as "3 Std. 12 Min.". */
export function formatTotal(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  if (minutes < 1) return `${Math.round(seconds)} Sek.`
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours} Std. ${minutes % 60} Min.` : `${minutes} Min.`
}

export function formatSize(bytes: number): string {
  const mb = bytes / 1024 ** 2
  if (mb >= 1024) return `${(mb / 1024).toFixed(1).replace('.', ',')} GB`
  return `${mb < 10 ? mb.toFixed(1).replace('.', ',') : Math.round(mb)} MB`
}

export function formatDay(timestamp: number, now = Date.now()): string {
  const value = new Date(timestamp)
  const today = new Date(now)
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (value.toDateString() === today.toDateString()) return 'Heute'
  if (value.toDateString() === yesterday.toDateString()) return 'Gestern'
  return value.getFullYear() === today.getFullYear() ? day.format(value) : dayWithYear.format(value)
}

export const formatTime = (timestamp: number): string => time.format(timestamp)
export const formatDate = (timestamp: number): string => date.format(timestamp)
