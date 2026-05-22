"use client"

import { HexColorInput, HexColorPicker } from "react-colorful"
import { useTranslations } from "next-intl"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

import { PRESET_COLORS } from "../lib/tag-colors"

/**
 * Preset swatches + a custom hex picker. Shared by the tags page (create/edit)
 * and the inline create-tag popover in the editor.
 */
export function ColorPicker({
  value,
  onChange,
  ariaLabel,
}: {
  value: string
  onChange: (next: string) => void
  ariaLabel: string
}) {
  const isPreset = PRESET_COLORS.some(
    (preset) => preset.toLowerCase() === value.toLowerCase()
  )
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-1.5"
    >
      {PRESET_COLORS.map((swatch) => {
        const selected = isPreset && value.toLowerCase() === swatch.toLowerCase()
        return (
          <button
            key={swatch}
            role="radio"
            aria-checked={selected}
            aria-label={swatch}
            type="button"
            onClick={() => onChange(swatch)}
            className={cn(
              "size-6 rounded-full ring-1 ring-foreground/15 outline-none transition-transform",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              selected && "scale-110 ring-2 ring-foreground"
            )}
            style={{ backgroundColor: swatch }}
          />
        )
      })}
      <CustomColorTrigger value={value} isPreset={isPreset} onChange={onChange} />
    </div>
  )
}

function CustomColorTrigger({
  value,
  isPreset,
  onChange,
}: {
  value: string
  isPreset: boolean
  onChange: (next: string) => void
}) {
  const t = useTranslations("segmentation.tagsPage.customColor")
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          role="radio"
          aria-checked={!isPreset}
          aria-label={t("triggerLabel")}
          type="button"
          className={cn(
            "size-6 rounded-full ring-1 ring-foreground/15 outline-none transition-transform",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            !isPreset && "scale-110 ring-2 ring-foreground"
          )}
          style={
            isPreset
              ? {
                  background:
                    "conic-gradient(from 0deg, #ef4444, #f59e0b, #22c55e, #0ea5e9, #6366f1, #a855f7, #ec4899, #ef4444)",
                }
              : { backgroundColor: value }
          }
        />
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} className="w-[15rem] space-y-3">
        <HexColorPicker
          color={value}
          onChange={onChange}
          style={{ width: "100%", height: "9.5rem" }}
        />
        <div className="flex items-center gap-2">
          <span className="text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
            HEX
          </span>
          <HexColorInput
            color={value}
            onChange={onChange}
            prefixed
            className={cn(
              "h-8 flex-1 rounded-md border border-input bg-transparent px-2 font-mono text-xs uppercase outline-none",
              "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            )}
          />
          <span
            aria-hidden
            className="inline-block size-5 shrink-0 rounded-full ring-1 ring-foreground/15"
            style={{ backgroundColor: value }}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}
