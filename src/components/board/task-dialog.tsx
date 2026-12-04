import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { cn } from "cn"
import { CheckCircle2Icon, CircleDashedIcon, CircleDotIcon, GripVerticalIcon, Trash2Icon, XIcon } from "lucide-react"

import { isTaskComplete, subtaskProgress } from "@/lib/task-utils"
import type { Column, Subtask, Task } from "@/lib/types"
import { useBoards } from "@/store/boards"

import { Check } from "./check"
import { Composer } from "./composer"
import { ConfirmButton } from "./confirm-button"
import { InlineEdit } from "./inline-edit"

type TaskDialogProps = {
  boardId: string
  task: Task | null
  column: Column | null
  onClose: () => void
}

export function TaskDialog({ boardId, task, column, onClose }: TaskDialogProps) {
  // Keep the last task around so the body stays rendered during the close animation.
  const [kept, setKept] = React.useState<{ task: Task; column: Column | null } | null>(null)
  if (task && (kept?.task !== task || kept?.column !== column)) {
    setKept({ task, column })
  }
  const shown = task ?? kept?.task ?? null
  const shownColumn = task ? column : (kept?.column ?? null)

  return (
    <Dialog.Root open={task !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 dark:bg-black/65" />
        <Dialog.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[min(88svh,760px)] w-[min(92vw,720px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-popover text-popover-foreground shadow-lift ring-1 ring-border outline-none",
            "transition-all duration-250 ease-out-expo data-[ending-style]:translate-y-[calc(-50%+8px)] data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:translate-y-[calc(-50%+12px)] data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0"
          )}
        >
          {shown && (
            <TaskDialogBody
              key={shown.id}
              boardId={boardId}
              task={shown}
              column={shownColumn}
              onClose={onClose}
            />
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

type BodyProps = { boardId: string; task: Task; column: Column | null; onClose: () => void }

function TaskDialogBody({ boardId, task, column, onClose }: BodyProps) {
  const { dispatch } = useBoards()
  const complete = isTaskComplete(task)
  const progress = subtaskProgress(task)
  const remaining = progress.total - progress.done

  // The body is keyed by task id, so the initial value is always the right task's notes.
  const [notes, setNotes] = React.useState(task.notes)

  const commitNotes = () => {
    if (notes !== task.notes) {
      dispatch({ type: "task/update", boardId, taskId: task.id, patch: { notes } })
    }
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )
  const subtaskIds = React.useMemo(() => task.subtasks.map((s) => s.id), [task.subtasks])

  const onSubtaskDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = subtaskIds.indexOf(String(active.id))
    const to = subtaskIds.indexOf(String(over.id))
    if (from >= 0 && to >= 0) dispatch({ type: "subtask/move", boardId, taskId: task.id, from, to })
  }

  const status = complete
    ? { icon: CheckCircle2Icon, tone: "text-success", title: "Completed", body: "Marked done and every subtask is checked." }
    : task.done
      ? {
          icon: CircleDotIcon,
          tone: "text-brass",
          title: "Marked done, not yet complete",
          body: `${remaining} subtask${remaining === 1 ? "" : "s"} still open. Finish ${remaining === 1 ? "it" : "them"} to complete the task.`,
        }
      : progress.total > 0 && progress.done === progress.total
        ? { icon: CircleDashedIcon, tone: "text-brass", title: "All subtasks done", body: "Mark the task itself done to complete it." }
        : { icon: CircleDashedIcon, tone: "text-muted-foreground", title: "In progress", body: progress.total > 0 ? `${progress.done} of ${progress.total} subtasks done.` : "No subtasks yet." }

  const StatusIcon = status.icon

  return (
    <>
      <div className="flex items-start gap-3 border-b border-border px-6 pt-5 pb-4">
        <Check
          checked={task.done}
          partial={task.done && !complete}
          onChange={(done) => dispatch({ type: "task/update", boardId, taskId: task.id, patch: { done } })}
          label={task.done ? "Mark task as not done" : "Mark task as done"}
          className="mt-2 size-5"
        />
        <div className="min-w-0 flex-1">
          {column && (
            <p className="mb-0.5 text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
              {column.title}
            </p>
          )}
          <Dialog.Title
            render={
              <InlineEdit
                as="h2"
                multiline
                value={task.title}
                onCommit={(title) => dispatch({ type: "task/update", boardId, taskId: task.id, patch: { title } })}
                ariaLabel="task title"
                className={cn(
                  "font-display block text-[28px] leading-[1.05]",
                  complete && "text-muted-foreground line-through decoration-brass/70 decoration-2"
                )}
              />
            }
          />
        </div>
        <Dialog.Close
          aria-label="Close"
          className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-foreground/6 hover:text-foreground focus-visible:ring-2 focus-visible:ring-brass/60 focus-visible:outline-none"
        >
          <XIcon className="size-4" />
        </Dialog.Close>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[1fr_220px]">
        <div className="flex flex-col gap-6 px-6 py-5">
          <section>
            <SectionLabel>Notes</SectionLabel>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={commitNotes}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder="Add context, links, or a checklist of thoughts…"
              rows={3}
              className="mt-2 w-full resize-none rounded-lg border border-transparent bg-foreground/[0.035] px-3 py-2.5 text-sm leading-relaxed outline-none transition placeholder:text-muted-foreground/60 hover:border-border focus:border-brass/50 focus:bg-transparent focus:ring-3 focus:ring-brass/15"
            />
          </section>

          <section>
            <div className="flex items-baseline justify-between">
              <SectionLabel>Subtasks</SectionLabel>
              {progress.total > 0 && (
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {progress.done}/{progress.total}
                </span>
              )}
            </div>
            {progress.total > 0 && (
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-foreground/8">
                <div
                  className={cn("h-full rounded-full transition-[width] duration-500 ease-out-expo", progress.ratio === 1 ? "bg-success" : "bg-brass")}
                  style={{ width: `${progress.ratio * 100}%` }}
                />
              </div>
            )}

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onSubtaskDragEnd}>
              <SortableContext items={subtaskIds} strategy={verticalListSortingStrategy}>
                <ul className="mt-3 flex flex-col gap-1">
                  {task.subtasks.map((subtask) => (
                    <SubtaskRow
                      key={subtask.id}
                      subtask={subtask}
                      onToggle={(done) =>
                        dispatch({ type: "subtask/update", boardId, taskId: task.id, subtaskId: subtask.id, patch: { done } })
                      }
                      onRename={(title) =>
                        dispatch({ type: "subtask/update", boardId, taskId: task.id, subtaskId: subtask.id, patch: { title } })
                      }
                      onDelete={() =>
                        dispatch({ type: "subtask/delete", boardId, taskId: task.id, subtaskId: subtask.id })
                      }
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>

            <div className="mt-2">
              <Composer
                label="Add subtask"
                placeholder="Break it down…"
                onSubmit={(title) => dispatch({ type: "subtask/add", boardId, taskId: task.id, title })}
              />
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-5 border-t border-border bg-foreground/[0.025] px-5 py-5 md:border-t-0 md:border-l">
          <div>
            <SectionLabel>Status</SectionLabel>
            <div className="mt-2 flex items-start gap-2.5">
              <StatusIcon className={cn("mt-0.5 size-4 shrink-0", status.tone)} />
              <div>
                <p className={cn("text-sm font-medium", status.tone)}>{status.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{status.body}</p>
              </div>
            </div>
          </div>

          <div>
            <SectionLabel>Created</SectionLabel>
            <p className="mt-1.5 text-sm tabular-nums">
              {new Date(task.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
            </p>
          </div>

          <div className="mt-auto border-t border-border pt-4">
            <ConfirmButton
              onConfirm={() => {
                dispatch({ type: "task/delete", boardId, taskId: task.id })
                onClose()
              }}
              confirmLabel="Delete task?"
              className="w-full justify-center"
            >
              <Trash2Icon className="size-3.5" />
              Delete task
            </ConfirmButton>
          </div>
        </aside>
      </div>
    </>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">{children}</h3>
  )
}

type SubtaskRowProps = {
  subtask: Subtask
  onToggle: (done: boolean) => void
  onRename: (title: string) => void
  onDelete: () => void
}

function SubtaskRow({ subtask, onToggle, onRename, onDelete }: SubtaskRowProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: subtask.id })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group/sub flex items-center gap-2 rounded-lg py-1 pr-1 pl-1 transition-colors",
        isDragging ? "ghost-slot z-10 [&>*]:invisible" : "hover:bg-foreground/[0.035]"
      )}
    >
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
        className="grid size-6 shrink-0 cursor-grab place-items-center rounded text-muted-foreground/40 opacity-0 transition group-hover/sub:opacity-100 hover:text-brass focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-brass/60 focus-visible:outline-none active:cursor-grabbing"
      >
        <GripVerticalIcon className="size-3.5" />
      </button>
      <Check checked={subtask.done} onChange={onToggle} label={subtask.title} size="sm" />
      <InlineEdit
        value={subtask.title}
        onCommit={onRename}
        ariaLabel="subtask title"
        className={cn(
          "min-w-0 flex-1 text-sm",
          subtask.done && "text-muted-foreground line-through decoration-brass/60"
        )}
      />
      <button
        type="button"
        aria-label="Delete subtask"
        onClick={onDelete}
        className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground/60 opacity-0 transition group-hover/sub:opacity-100 hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-destructive/50 focus-visible:outline-none"
      >
        <XIcon className="size-3.5" />
      </button>
    </li>
  )
}
