import type { Tag } from "@/services/segmentation/types"

export function WorkspaceTagsReadOnly({
  tags,
  emptyLabel,
  colorAriaLabel,
}: {
  tags: Tag[]
  emptyLabel: string
  colorAriaLabel: string
}) {
  if (tags.length === 0) {
    return (
      <p className="mx-auto max-w-md rounded-xl border border-dashed border-border/60 px-6 py-12 text-center text-sm text-muted-foreground">
        {emptyLabel}
      </p>
    )
  }

  return (
    <ul className="divide-y divide-border/60 rounded-xl border border-border/60">
      {tags.map((tag) => (
        <li
          key={tag.public_id}
          className="flex items-start gap-3 px-4 py-3"
        >
          <span
            aria-label={colorAriaLabel}
            className="mt-1.5 inline-block size-3 shrink-0 rounded-full ring-1 ring-foreground/15"
            style={{ backgroundColor: tag.color }}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">{tag.name}</p>
            {tag.description ? (
              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                {tag.description}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}
