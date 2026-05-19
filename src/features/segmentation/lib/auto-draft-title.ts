export function autoDraftTitle({
  prefix,
  now,
  locale,
}: {
  prefix: string
  now: Date
  locale: string
}): string {
  const formatter = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
  return `${prefix} · ${formatter.format(now)}`
}
