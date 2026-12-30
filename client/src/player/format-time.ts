/** Formats seconds as m:ss, or h:mm:ss from one hour on. */
export function formatTime(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  const pad = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(total % 60)}` : `${minutes}:${pad(total % 60)}`;
}
