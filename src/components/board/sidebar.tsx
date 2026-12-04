import * as React from "react"
import { cn } from "cn"
import { LayoutGridIcon, MoonIcon, SunIcon, XIcon } from "lucide-react"

import { useTheme } from "@/components/theme-provider"
import { boardStats } from "@/lib/task-utils"
import type { Board } from "@/lib/types"

import { Composer } from "./composer"

type SidebarProps = {
  boards: Board[]
  activeBoardId: string | null
  onSelect: (boardId: string) => void
  onCreate: (name: string) => void
  open: boolean
  onClose: () => void
}

export function Sidebar({ boards, activeBoardId, onSelect, onCreate, open, onClose }: SidebarProps) {
  return (
    <>
      {/* Mobile scrim */}
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-30 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200 md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[264px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-300 ease-out-expo md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-start justify-between px-5 pt-6 pb-5">
          <div>
            <span className="font-display block text-[34px] leading-none italic">Folio</span>
            <p className="mt-1.5 text-[10.5px] font-medium tracking-[0.2em] text-sidebar-foreground/70 uppercase">
              {boards.length} board{boards.length === 1 ? "" : "s"} · local
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="grid size-8 place-items-center rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-foreground/10 md:hidden"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3" aria-label="Boards">
          <ul className="flex flex-col gap-0.5">
            {boards.map((board, i) => {
              const stats = boardStats(board)
              const isActive = board.id === activeBoardId
              return (
                <li key={board.id} className="animate-rise" style={{ animationDelay: `${i * 30}ms` }}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(board.id)
                      onClose()
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "relative flex w-full flex-col gap-1.5 rounded-lg px-3 py-2.5 text-left transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring/60",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-card"
                        : "text-sidebar-foreground/75 hover:bg-sidebar-foreground/8 hover:text-sidebar-foreground"
                    )}
                  >
                    {isActive && (
                      <span className="absolute top-2.5 bottom-2.5 left-0 w-[2.5px] rounded-full bg-current" />
                    )}
                    <span className="flex items-center justify-between gap-3">
                      <span className={cn("truncate text-sm", isActive && "font-medium")}>{board.name}</span>
                      <span className="shrink-0 font-mono text-[10.5px] tabular-nums opacity-70">
                        {stats.complete}/{stats.total}
                      </span>
                    </span>
                    <span className="h-[2px] w-full overflow-hidden rounded-full bg-current/15">
                      <span
                        className={cn("block h-full rounded-full transition-[width] duration-500 ease-out-expo", stats.ratio === 1 && stats.total > 0 ? "bg-success" : "bg-current/80")}
                        style={{ width: `${stats.ratio * 100}%` }}
                      />
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="mt-2 px-0.5">
            <Composer
              label="New board"
              placeholder="Board name"
              onSubmit={(name) => {
                onCreate(name)
                onClose()
              }}
              keepOpen={false}
              buttonClassName="text-sidebar-foreground/75 hover:bg-sidebar-foreground/8 hover:text-sidebar-foreground"
            />
          </div>
        </nav>

        <footer className="flex items-center justify-between border-t border-sidebar-border px-4 py-3">
          <ThemeToggle />
          <p className="text-[10.5px] text-sidebar-foreground/70">
            Press <kbd className="rounded border border-sidebar-border px-1 font-mono">D</kbd> for theme
          </p>
        </footer>
      </aside>
    </>
  )
}

function useResolvedTheme() {
  const { theme } = useTheme()
  const [system, setSystem] = React.useState<"dark" | "light">(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  )
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = () => setSystem(mq.matches ? "dark" : "light")
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])
  return theme === "system" ? system : theme
}

function ThemeToggle() {
  const { setTheme } = useTheme()
  const resolved = useResolvedTheme()
  const next = resolved === "dark" ? "light" : "dark"
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
      className="grid size-8 place-items-center rounded-lg text-sidebar-foreground/80 transition hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/60 focus-visible:outline-none"
    >
      {resolved === "dark" ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
    </button>
  )
}

export function MenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Open boards menu"
      className="grid size-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-foreground/6 hover:text-foreground md:hidden"
    >
      <LayoutGridIcon className="size-4" />
    </button>
  )
}
