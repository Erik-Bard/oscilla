const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function playedAgo(playedAt: string, now = Date.now()) {
  const minutes = Math.round((Date.parse(playedAt) - now) / 60_000);
  if (minutes > -1) return "just now";
  if (minutes > -60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relative.format(hours, "hour");
  return relative.format(Math.round(hours / 24), "day");
}
