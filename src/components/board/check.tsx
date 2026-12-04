import { cn } from "cn"
import { CheckIcon } from "lucide-react"

type CheckProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  size?: "sm" | "md"
  /** Visual hint: the task is marked done but has pending subtasks. */
  partial?: boolean
  className?: string
}

/** A brass checkbox with a satisfying pop. */
export function Check({ checked, onChange, label, size = "md", partial, className }: CheckProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className={cn(
        "group/check grid shrink-0 place-items-center rounded-full border transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-brass/60 focus-visible:ring-offset-2 focus-visible:ring-offset-card",
        size === "md" ? "size-[18px]" : "size-4",
        checked
          ? partial
            ? "border-brass bg-transparent text-brass"
            : "border-brass bg-brass text-brass-foreground shadow-[0_0_0_4px_color-mix(in_oklch,var(--brass)_18%,transparent)]"
          : "border-foreground/30 bg-transparent text-transparent hover:border-brass hover:bg-brass/10",
        className
      )}
    >
      <CheckIcon
        strokeWidth={3}
        className={cn(
          size === "md" ? "size-3" : "size-2.5",
          checked ? "animate-pop" : "opacity-0 group-hover/check:opacity-40 group-hover/check:text-brass"
        )}
      />
    </button>
  )
}
