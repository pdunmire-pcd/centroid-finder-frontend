import type { JobRecord, TrackPoint } from '../../types'

// Small formatting helpers shared by the Jobs and Job results pages.
// Pure functions (no React), so they are unit tested in tests/results.

/** Long ids (like UUIDs) are cut to 8 characters; short ones are kept. */
export function shortJobId(jobId: string): string {
  return jobId.length <= 12 ? jobId : jobId.slice(0, 8)
}

/** "ff0000" or "#ff0000" -> "#ff0000" (lower case) */
export function toCssHex(color: string): string {
  return `#${color.replace('#', '').toLowerCase()}`
}

/** "3 min ago", "2 h ago", "yesterday"... `now` is a parameter so tests can fix it. */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const seconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000)
  const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' })
  const abs = Math.abs(seconds)
  if (abs < 45) return 'just now'
  if (abs < 3600) return format.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return format.format(Math.round(seconds / 3600), 'hour')
  return format.format(Math.round(seconds / 86400), 'day')
}

/** Full local date and time, e.g. "19 Nov 2026, 10:24:00" */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  })
}

/** 83.4 -> "1:23.4"; 9.04 -> "0:09.0" */
export function formatSeconds(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds - m * 60
  return `${m}:${s.toFixed(1).padStart(4, '0')}`
}

/** How long a job took, e.g. "2 min 10 s". Undefined while it is still running. */
export function formatJobDuration(job: JobRecord): string | undefined {
  if (!job.finishedAt) return undefined
  const total = Math.round((new Date(job.finishedAt).getTime() - new Date(job.startedAt).getTime()) / 1000)
  const m = Math.floor(total / 60)
  return m > 0 ? `${m} min ${total % 60} s` : `${total} s`
}

// Arrows for 0, 45, 90 ... 315 degrees (0 = right, 90 = up, like the JAR)
const DIRECTION_ARROWS = ['→', '↗', '↑', '↖', '←', '↙', '↓', '↘']

/** 225 -> "↙". Rounds to the closest of the 8 arrows (22.5 rounds up to ↗). */
export function directionArrow(degrees: number): string {
  // which 45-degree step is closest; % 8 turns step 8 (360) back into 0 (→)
  const step = Math.round(degrees / 45) % 8
  return DIRECTION_ARROWS[step]
}

/**
 * Speed and direction of one frame, e.g. "34.5 px/s ↙ 225°".
 * No speed (first frame, a gap, or an old 3-column CSV) -> "–".
 * Speed but no direction means the object didn't move -> "0.0 px/s (not moving)".
 */
export function formatSpeed(point: TrackPoint | null): string {
  if (!point || point.speed === undefined) return '–'
  const speed = `${point.speed.toFixed(1)} px/s`
  if (point.direction === undefined) return `${speed} (not moving)`
  return `${speed} ${directionArrow(point.direction)} ${Math.round(point.direction)}°`
}

export type JobFilter = 'all' | JobRecord['status']

/** Jobs with the chosen status, newest first. Does not change the input array. */
export function filterJobs(jobs: JobRecord[], filter: JobFilter): JobRecord[] {
  return jobs
    .filter((job) => filter === 'all' || job.status === filter)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
}

/** Link to the Analyze page with this job's settings filled in. */
export function runAgainUrl(job: JobRecord): string {
  const params = new URLSearchParams({ color: job.targetColor, threshold: String(job.threshold) })
  return `/analyze/${encodeURIComponent(job.filename)}?${params}`
}
