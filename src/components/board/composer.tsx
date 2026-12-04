import * as React from "react"
import { cn } from "cn"
import { PlusIcon } from "lucide-react"

type ComposerProps = {
  label: string
  placeholder: string
  onSubmit: (value: string) => void
  className?: string
  buttonClassName?: string
  /** Keep the field open after submitting for rapid entry. */
  keepOpen?: boolean
  autoFocus?: boolean
}

/**
 * A ghost "+ Add ..." button that turns into a text field.
 * Enter submits, Escape closes, blur closes when empty.
 */
export function Composer({
  label,
  placeholder,
  onSubmit,
  className,
  buttonClassName,
  keepOpen = true,
  autoFocus = false,
}: ComposerProps) {
  const [open, setOpen] = React.useState(autoFocus)
  const [value, setValue] = React.useState("")
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  const submit = () => {
    const next = value.trim()
    if (!next) {
      setOpen(false)
      return
    }
    onSubmit(next)
    setValue("")
    if (!keepOpen) setOpen(false)
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "group/composer flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-muted-foreground transition-all duration-200 hover:bg-foreground/[0.04] hover:text-foreground focus-visible:ring-2 focus-visible:ring-brass/60 focus-visible:outline-none",
          buttonClassName
        )}
      >
        <span className="grid size-5 place-items-center rounded-md border border-dashed border-foreground/25 transition-colors group-hover/composer:border-brass group-hover/composer:text-brass">
          <PlusIcon className="size-3" />
        </span>
        {label}
      </button>
    )
  }

  return (
    <form
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        onBlur={() => {
          if (!value.trim()) setOpen(false)
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setValue("")
            setOpen(false)
          }
          e.stopPropagation()
        }}
        className="w-full rounded-lg border border-brass/50 bg-card px-3 py-2 text-sm shadow-card outline-none placeholder:text-muted-foreground/70 focus:border-brass focus:ring-3 focus:ring-brass/20"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-border bg-background/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
        ↵
      </kbd>
    </form>
  )
}
