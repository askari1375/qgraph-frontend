import { toArabicDigits } from "@/features/quran/lib/format"
import { cn } from "@/lib/utils"

// The classic ayah-end rosette is normally produced by an OpenType GSUB
// substitution that combines U+06DD with the following Arabic-Indic digit
// into a single glyph. Amiri ships that rule, but iOS Safari (and any
// fallback Arabic font without the rule) renders U+06DD and the digit as
// two separate glyphs, so the number visually escapes the ornament. The
// marker is therefore drawn as a minimal SVG circle so it renders the same
// across every device and font.

function digitTextClass(number: number): string {
  if (number < 10) return "text-[0.62em]"
  if (number < 100) return "text-[0.52em]"
  return "text-[0.42em]"
}

type AyahMarkerProps = {
  number: number
  className?: string
}

/** Inline verse-end marker: a thin circle with the Arabic-Indic ayah number centred inside. */
export function AyahMarker({ number, className }: AyahMarkerProps) {
  return (
    <span
      aria-hidden
      data-ayah-marker
      data-ayah-number={number}
      className={cn(
        "relative inline-flex h-[1.55em] w-[1.55em] flex-none select-none items-center justify-center align-middle",
        className
      )}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        className="absolute inset-0 h-full w-full"
      >
        <circle cx="20" cy="20" r="15" />
      </svg>
      <span
        className={cn(
          "relative font-(family-name:--font-arabic) leading-none",
          digitTextClass(number)
        )}
      >
        {toArabicDigits(number)}
      </span>
    </span>
  )
}
