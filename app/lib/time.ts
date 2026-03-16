export function timeAgo(date: Date | string): string {
  const ms = Date.now() - new Date(date).getTime()
  const totalMinutes = Math.floor(ms / 60_000)
  const totalHours = Math.floor(totalMinutes / 60)
  const totalDays = Math.floor(totalHours / 24)

  if (totalMinutes < 1) return 'just now'
  if (totalMinutes < 60) return `${totalMinutes}m`

  const remMinutes = totalMinutes % 60
  if (totalHours < 24) {
    return remMinutes > 0 ? `${totalHours}h ${remMinutes}m` : `${totalHours}h`
  }

  const remHours = totalHours % 24
  return remHours > 0 ? `${totalDays}d ${remHours}h` : `${totalDays}d`
}

export function toDatetimeLocal(date: Date | string): string {
  const d = new Date(date)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
