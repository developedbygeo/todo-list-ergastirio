import * as React from "react"
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { cn } from "cn"
import { GripVerticalIcon, Trash2Icon } from "lucide-react"

import { columnStats } from "@/lib/task-utils"
import type { Column } from "@/lib/types"

import { Composer } from "./composer"
import { ConfirmButton } from "./confirm-button"
import { InlineEdit } from "./inline-edit"
import { TaskCard, TaskCardContent } from "./task-card"

type ColumnViewProps = {
  column: Column
  isDropTarget: boolean
  onRename: (title: string) => void
  onDelete: () => void
  onAddTask: (title: string) => void
  onOpenTask: (taskId: string) => void
  onToggleDone: (taskId: string, done: boolean) => void
}

export function ColumnView({
  column,
  isDropTarget,
  onRename,
  onDelete,
  onAddTask,
  onOpenTask,
  onToggleDone,
}: ColumnViewProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: column.id,
    data: { type: "column" },
  })
  const taskIds = React.useMemo(() => column.tasks.map((t) => t.id), [column.tasks])
  const stats = columnStats(column)

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <section
      ref={setNodeRef}
      style={style}
      aria-label={`${column.title} column`}
      className={cn(
        "flex max-h-full w-[300px] shrink-0 flex-col rounded-2xl",
        isDragging && "ghost-slot"
      )}
    >
      <div
        className={cn(
          "flex max-h-full min-h-0 flex-col rounded-2xl bg-surface/85 hairline backdrop-blur-sm transition-all duration-200",
          isDropTarget && "bg-brass/[0.07] shadow-[0_0_0_1px_color-mix(in_oklch,var(--brass)_55%,transparent)]",
          isDragging && "invisible"
        )}
      >
        <header
          {...attributes}
          {...listeners}
          className="flex cursor-grab items-center gap-2 px-3 pt-3 pb-2 select-none outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-brass/60 rounded-t-2xl"
        >
          <GripVerticalIcon className="size-3.5 shrink-0 text-muted-foreground/50" />
          <InlineEdit
            as="h2"
            value={column.title}
            onCommit={onRename}
            ariaLabel="column title"
            className="font-display min-w-0 flex-1 truncate text-[21px] leading-none"
          />
          <span
            className="ml-1 shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground"
            title={`${stats.complete} of ${stats.total} complete`}
          >
            {stats.complete}
            <span className="text-muted-foreground/50">/</span>
            {stats.total}
          </span>
          <ConfirmButton onConfirm={onDelete} title="Delete column" confirmLabel="Delete?">
            <Trash2Icon className="size-3.5" />
          </ConfirmButton>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-1">
          <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
            <ul className="flex min-h-14 flex-col gap-2 py-1">
              {column.tasks.map((task, index) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  columnId={column.id}
                  index={index}
                  onOpen={onOpenTask}
                  onToggleDone={onToggleDone}
                />
              ))}
              {column.tasks.length === 0 && (
                <li
                  className={cn(
                    "grid h-14 place-items-center rounded-xl border border-dashed border-foreground/12 text-xs text-muted-foreground/70 transition-colors",
                    isDropTarget && "border-brass/60 text-brass"
                  )}
                >
                  {isDropTarget ? "Release to drop" : "No tasks yet"}
                </li>
              )}
            </ul>
          </SortableContext>
        </div>

        <footer className="px-2.5 pt-1 pb-2.5">
          <Composer label="Add task" placeholder="What needs doing?" onSubmit={onAddTask} />
        </footer>
      </div>
    </section>
  )
}

/** What floats under the cursor while a whole column is being dragged. */
export function ColumnPreview({ column }: { column: Column }) {
  const stats = columnStats(column)
  const visible = column.tasks.slice(0, 3)
  const hidden = column.tasks.length - visible.length
  return (
    <div className="w-[300px] rotate-[1deg] scale-[1.02] cursor-grabbing rounded-2xl bg-surface shadow-lift ring-1 ring-brass/50">
      <header className="flex items-center gap-2 px-3 pt-3 pb-2">
        <GripVerticalIcon className="size-3.5 text-brass" />
        <h2 className="font-display flex-1 truncate text-[21px] leading-none">{column.title}</h2>
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {stats.complete}/{stats.total}
        </span>
      </header>
      <div className="flex flex-col gap-2 px-2.5 pb-3">
        {visible.map((task) => (
          <TaskCardContent key={task.id} task={task} />
        ))}
        {hidden > 0 && (
          <p className="px-1 text-center text-[11px] text-muted-foreground">+{hidden} more</p>
        )}
      </div>
    </div>
  )
}
