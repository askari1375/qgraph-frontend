import { ArrowLeft } from "lucide-react"
import Link from "next/link"

import { cn } from "@/lib/utils"

export function BackLink({
  href,
  label,
  ariaLabel,
  className,
}: {
  href: string
  label: string
  ariaLabel?: string
  className?: string
}) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={cn(
        "group inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground outline-none transition-colors",
        "hover:text-foreground focus-visible:text-foreground",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm",
        className
      )}
    >
      <ArrowLeft
        aria-hidden
        className="size-3 transition-transform group-hover:-translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:translate-x-0.5"
      />
      {label}
    </Link>
  )
}
