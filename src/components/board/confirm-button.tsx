import * as React from "react"
import { cn } from "cn"

type ConfirmButtonProps = {
  onConfirm: () => void
  children: React.ReactNode
  confirmLabel?: string
  className?: string
  title?: string
}

/** Two-step destructive button: first click arms it, second click confirms. Auto-disarms. */
export function ConfirmButton({
  onConfirm,
  children,
  confirmLabel = "Confirm",
  className,
  title,
}: ConfirmButtonProps) {
  const [armed, setArmed] = React.useState(false)

  React.useEffect(() => {
    if (!armed) return
    const id = window.setTimeout(() => setArmed(false), 3000)
    return () => window.clearTimeout(id)
  }, [armed])

  return (
    <button
      type="button"
      title={title}
      onClick={(e) => {
        e.stopPropagation()
        if (armed) {
          onConfirm()
          setArmed(false)
        } else {
          setArmed(true)
        }
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onBlur={() => setArmed(false)}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-destructive/50",
        armed
          ? "bg-destructive text-white shadow-[0_0_0_3px_color-mix(in_oklch,var(--destructive)_25%,transparent)]"
          : "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
        className
      )}
    >
      {armed ? confirmLabel : children}
    </button>
  )
}
