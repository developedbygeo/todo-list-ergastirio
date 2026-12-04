import * as React from "react"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { cn } from "cn"
import { ArrowUpRightIcon, ListChecksIcon } from "lucide-react"

import { isTaskComplete, subtaskProgress } from "@/lib/task-utils"
import type { Task } from "@/lib/types"

import { Check } from "./check"

type TaskCardContentProps = {
  task: Task
  onToggleDone?: (done: boolean) => void
  onOpen?: () => void
  lifted?: boolean
  className?: string
}

/** Pure presentation of a task. Used both in the list and in the drag overlay. */
export function TaskCardContent({
  task,
  onToggleDone,
  onOpen,
  lifted = false,
  className,
}: TaskCardContentProps) {
  const complete = isTaskComplete(task)
  const progress = subtaskProgress(task)
  const partial = task.done && !complete
  const remaining = progress.total - progress.done

  return (
    <article
      className={cn(
        "group/card relative rounded-xl border bg-card p-3.5 shadow-card transition-all duration-200 ease-out-expo",
        complete
          ? "border-border/60 bg-card/60"
          : "border-border hover:-translate-y-px hover:border-brass/40 hover:shadow-lift",
        lifted &&
          "rotate-[1.5deg] scale-[1.03] cursor-grabbing border-brass/60 bg-card shadow-lift",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Check
          checked={task.done}
          partial={partial}
          onChange={onToggleDone ?? (() => {})}
          label={task.done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
          className="mt-px"
        />
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "text-[13.5px] leading-snug font-medium text-card-foreground transition-colors",
              complete && "text-muted-foreground line-through decoration-brass/70 decoration-[1.5px]"
            )}
          >
            {task.title}
          </p>
          {task.notes && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {task.notes}
            </p>
          )}
          {progress.total > 0 && (
            <div className="mt-2.5 flex items-center gap-2">
              <ListChecksIcon className="size-3 text-muted-foreground/70" />
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/8">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-500 ease-out-expo",
                    progress.ratio === 1 ? "bg-success" : "bg-brass"
                  )}
                  style={{ width: `${progress.ratio * 100}%` }}
                />
              </div>
              <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
                {progress.done}/{progress.total}
              </span>
            </div>
          )}
          {partial && (
            <p className="mt-2 text-[11px] font-medium text-brass">
              Marked done · {remaining} subtask{remaining === 1 ? "" : "s"} remaining
            </p>
          )}
        </div>
      </div>

      {onOpen && (
        <button
          type="button"
          aria-label={`Open "${task.title}"`}
          onClick={(e) => {
            e.stopPropagation()
            onOpen()
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          className="absolute top-2 right-2 grid size-6 place-items-center rounded-md text-muted-foreground opacity-0 transition-all duration-150 group-hover/card:opacity-100 hover:bg-brass/15 hover:text-brass focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-brass/60 focus-visible:outline-none"
        >
          <ArrowUpRightIcon className="size-3.5" />
        </button>
      )}
    </article>
  )
}

type TaskCardProps = {
  task: Task
  columnId: string
  index: number
  onOpen: (taskId: string) => void
  onToggleDone: (taskId: string, done: boolean) => void
}

/** Sortable wrapper. While dragging, the original slot becomes a striped placeholder. */
export function TaskCard({ task, columnId, index, onOpen, onToggleDone }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: "task", columnId },
  })
  const wasDragging = React.useRef(false)

  React.useEffect(() => {
    if (isDragging) {
      wasDragging.current = true
      return
    }
    const id = window.setTimeout(() => {
      wasDragging.current = false
    }, 0)
    return () => window.clearTimeout(id)
  }, [isDragging])

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    animationDelay: `${Math.min(index, 8) * 40}ms`,
  }

  return (
    <li
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => {
        if (wasDragging.current) return
        onOpen(task.id)
      }}
      className={cn(
        "animate-rise list-none rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-brass/60",
        isDragging ? "ghost-slot cursor-grabbing" : "cursor-grab active:cursor-grabbing"
      )}
    >
      <div className={cn(isDragging && "invisible")}>
        <TaskCardContent
          task={task}
          onToggleDone={(done) => onToggleDone(task.id, done)}
          onOpen={() => onOpen(task.id)}
        />
      </div>
    </li>
  )
}
