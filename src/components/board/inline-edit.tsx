import * as React from "react"
import { cn } from "cn"

type InlineEditProps = {
  value: string
  onCommit: (value: string) => void
  className?: string
  inputClassName?: string
  /** Element rendered when idle. Defaults to a span. */
  as?: "span" | "h1" | "h2" | "h3"
  ariaLabel: string
  multiline?: boolean
}

/**
 * Click-to-edit text. Enter commits, Escape cancels, blur commits.
 * Empty values are rejected and the previous value restored.
 */
export function InlineEdit({
  value,
  onCommit,
  className,
  inputClassName,
  as: Tag = "span",
  ariaLabel,
  multiline = false,
}: InlineEditProps) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(value)
  const ref = React.useRef<HTMLInputElement & HTMLTextAreaElement>(null)

  const startEditing = () => {
    setDraft(value)
    setEditing(true)
  }

  React.useEffect(() => {
    if (editing) {
      ref.current?.focus()
      ref.current?.select()
    }
  }, [editing])

  const commit = () => {
    const next = draft.trim()
    if (next && next !== value) onCommit(next)
    setEditing(false)
  }

  const cancel = () => {
    setDraft(value)
    setEditing(false)
  }

  if (editing) {
    const shared = {
      ref,
      value: draft,
      "aria-label": ariaLabel,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setDraft(e.target.value),
      onBlur: commit,
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !(multiline && e.shiftKey)) {
          e.preventDefault()
          commit()
        }
        if (e.key === "Escape") {
          e.preventDefault()
          cancel()
        }
        e.stopPropagation()
      },
      onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
      className: cn(
        "w-full min-w-0 resize-none rounded-md bg-transparent outline-none ring-2 ring-brass/60 ring-offset-2 ring-offset-background",
        className,
        inputClassName
      ),
    }
    return multiline ? <textarea rows={2} {...shared} /> : <input {...shared} />
  }

  return (
    <Tag
      role="button"
      tabIndex={0}
      aria-label={`Edit ${ariaLabel}`}
      title="Click to edit"
      onClick={(e) => {
        e.stopPropagation()
        startEditing()
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          e.stopPropagation()
          startEditing()
        }
      }}
      className={cn(
        "cursor-text rounded-md decoration-brass/50 underline-offset-4 outline-none transition hover:underline focus-visible:ring-2 focus-visible:ring-brass/60",
        className
      )}
    >
      {value}
    </Tag>
  )
}
