import * as React from "react"
import {
  closestCenter,
  DndContext,
  DragOverlay,
  getFirstCollision,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import {
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable"
import { cn } from "cn"
import { Trash2Icon } from "lucide-react"

import { boardStats, findTask } from "@/lib/task-utils"
import type { Board, Column } from "@/lib/types"
import { useBoards } from "@/store/boards"

import { ColumnPreview, ColumnView } from "./column"
import { Composer } from "./composer"
import { ConfirmButton } from "./confirm-button"
import { InlineEdit } from "./inline-edit"
import { TaskCardContent } from "./task-card"
import { TaskDialog } from "./task-dialog"

type ActiveDrag = { id: string; type: "task" | "column" }

export function BoardView({ board }: { board: Board }) {
  const { dispatch } = useBoards()
  const boardId = board.id
  const columns = board.columns

  const [active, setActive] = React.useState<ActiveDrag | null>(null)
  const [overColumnId, setOverColumnId] = React.useState<string | null>(null)
  const [openTaskId, setOpenTaskId] = React.useState<string | null>(null)

  const snapshot = React.useRef<Column[] | null>(null)
  const lastOverId = React.useRef<UniqueIdentifier | null>(null)
  const recentlyMoved = React.useRef(false)

  const columnIds = React.useMemo(() => columns.map((c) => c.id), [columns])

  const findColumnId = React.useCallback(
    (id: UniqueIdentifier): string | undefined => {
      const asColumn = columns.find((c) => c.id === id)
      if (asColumn) return asColumn.id
      return columns.find((c) => c.tasks.some((t) => t.id === id))?.id
    },
    [columns]
  )

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  /**
   * Columns collide only with columns. Tasks prefer the task under the pointer,
   * then fall back to the column container (for empty columns / trailing space).
   */
  const collisionDetection: CollisionDetection = React.useCallback(
    (args) => {
      if (active?.type === "column") {
        return closestCenter({
          ...args,
          droppableContainers: args.droppableContainers.filter(
            (c) => c.data.current?.type === "column"
          ),
        })
      }

      const pointerCollisions = pointerWithin(args)
      const collisions = pointerCollisions.length > 0 ? pointerCollisions : rectIntersection(args)

      const typeOf = (id: UniqueIdentifier) =>
        args.droppableContainers.find((c) => c.id === id)?.data.current?.type

      let overId: UniqueIdentifier | null =
        collisions.find((c) => typeOf(c.id) === "task" && c.id !== args.active.id)?.id ??
        getFirstCollision(collisions, "id")

      if (overId != null) {
        const column = columns.find((c) => c.id === overId)
        if (column && column.tasks.length > 0) {
          // Hovering a column's chrome: snap to its nearest card so the slot preview is precise.
          const inside = closestCenter({
            ...args,
            droppableContainers: args.droppableContainers.filter(
              (c) => c.id !== args.active.id && column.tasks.some((t) => t.id === c.id)
            ),
          })
          overId = getFirstCollision(inside, "id") ?? overId
        }
        lastOverId.current = overId
        return [{ id: overId }]
      }

      if (recentlyMoved.current) lastOverId.current = args.active.id
      return lastOverId.current ? [{ id: lastOverId.current }] : []
    },
    [active, columns]
  )

  React.useEffect(() => {
    requestAnimationFrame(() => {
      recentlyMoved.current = false
    })
  }, [columns])

  const handleDragStart = ({ active: a }: DragStartEvent) => {
    const type = a.data.current?.type === "column" ? "column" : "task"
    setActive({ id: String(a.id), type })
    snapshot.current = columns
    setOverColumnId(type === "task" ? (findColumnId(a.id) ?? null) : null)
  }

  const handleDragOver = ({ active: a, over }: DragOverEvent) => {
    if (!over || a.data.current?.type === "column") return
    const activeColumnId = findColumnId(a.id)
    const overColumn = findColumnId(over.id)
    if (!overColumn) return
    setOverColumnId(overColumn)
    if (!activeColumnId || activeColumnId === overColumn) return

    const target = columns.find((c) => c.id === overColumn)!
    const overIndex = target.tasks.findIndex((t) => t.id === over.id)

    let newIndex: number
    if (over.id === overColumn) {
      newIndex = target.tasks.length
    } else {
      const translated = a.rect.current.translated
      const isBelow = translated ? translated.top > over.rect.top + over.rect.height / 2 : false
      newIndex = overIndex >= 0 ? overIndex + (isBelow ? 1 : 0) : target.tasks.length
    }

    recentlyMoved.current = true
    dispatch({ type: "task/move", boardId, taskId: String(a.id), toColumnId: overColumn, toIndex: newIndex })
  }

  const handleDragEnd = ({ active: a, over }: DragEndEvent) => {
    const type = a.data.current?.type

    if (type === "column") {
      if (over && a.id !== over.id) {
        const from = columnIds.indexOf(String(a.id))
        const to = columnIds.indexOf(String(over.id))
        if (from >= 0 && to >= 0) dispatch({ type: "column/move", boardId, from, to })
      }
    } else if (over) {
      const activeColumnId = findColumnId(a.id)
      const overColumn = findColumnId(over.id)
      if (activeColumnId && overColumn) {
        const target = columns.find((c) => c.id === overColumn)!
        const fromIndex = target.tasks.findIndex((t) => t.id === a.id)
        let toIndex = target.tasks.findIndex((t) => t.id === over.id)
        if (toIndex < 0) toIndex = target.tasks.length - 1
        if (activeColumnId !== overColumn || fromIndex !== toIndex) {
          dispatch({
            type: "task/move",
            boardId,
            taskId: String(a.id),
            toColumnId: overColumn,
            toIndex: Math.max(0, toIndex),
          })
        }
      }
    }

    setActive(null)
    setOverColumnId(null)
    snapshot.current = null
  }

  const handleDragCancel = () => {
    if (snapshot.current) {
      dispatch({ type: "board/setColumns", boardId, columns: snapshot.current })
    }
    setActive(null)
    setOverColumnId(null)
    snapshot.current = null
  }

  const toggleDone = (taskId: string, done: boolean) =>
    dispatch({ type: "task/update", boardId, taskId, patch: { done } })

  const stats = boardStats(board)
  const activeTask = active?.type === "task" ? findTask(board, active.id)?.task : undefined
  const activeColumn = active?.type === "column" ? columns.find((c) => c.id === active.id) : undefined
  const openTask = openTaskId ? findTask(board, openTaskId) : null

  return (
    <div className="flex h-full min-h-0 flex-col">
      <BoardHeader
        board={board}
        stats={stats}
        onRename={(name) => dispatch({ type: "board/rename", boardId, name })}
        onDelete={() => dispatch({ type: "board/delete", boardId })}
      />

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden px-6 pb-6 md:px-8">
          <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
            <div className="flex h-full items-start gap-5">
              {columns.map((column) => (
                <ColumnView
                  key={column.id}
                  column={column}
                  isDropTarget={active?.type === "task" && overColumnId === column.id}
                  onRename={(title) =>
                    dispatch({ type: "column/rename", boardId, columnId: column.id, title })
                  }
                  onDelete={() => dispatch({ type: "column/delete", boardId, columnId: column.id })}
                  onAddTask={(title) =>
                    dispatch({ type: "task/add", boardId, columnId: column.id, title })
                  }
                  onOpenTask={setOpenTaskId}
                  onToggleDone={toggleDone}
                />
              ))}

              <div
                className={cn(
                  "w-[300px] shrink-0 rounded-2xl border border-dashed border-foreground/12 p-2 transition-colors hover:border-brass/50",
                  columns.length === 0 && "animate-rise"
                )}
              >
                <Composer
                  label={columns.length === 0 ? "Create your first column" : "New column"}
                  placeholder="Column name, e.g. In review"
                  onSubmit={(title) => dispatch({ type: "column/add", boardId, title })}
                  keepOpen={false}
                  buttonClassName="py-2.5"
                />
              </div>
            </div>
          </SortableContext>
        </div>

        <DragOverlay
          dropAnimation={{ duration: 220, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}
          zIndex={50}
        >
          {activeTask ? (
            <TaskCardContent task={activeTask} lifted />
          ) : activeColumn ? (
            <ColumnPreview column={activeColumn} />
          ) : null}
        </DragOverlay>
      </DndContext>

      <TaskDialog
        boardId={boardId}
        task={openTask?.task ?? null}
        column={openTask?.column ?? null}
        onClose={() => setOpenTaskId(null)}
      />
    </div>
  )
}

type BoardHeaderProps = {
  board: Board
  stats: ReturnType<typeof boardStats>
  onRename: (name: string) => void
  onDelete: () => void
}

function BoardHeader({ board, stats, onRename, onDelete }: BoardHeaderProps) {
  const percent = Math.round(stats.ratio * 100)
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 py-5 pr-6 pl-14 md:px-8 md:pt-7">
      <div className="min-w-0">
        <p className="mb-1 text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Board
        </p>
        <InlineEdit
          as="h1"
          value={board.name}
          onCommit={onRename}
          ariaLabel="board name"
          className="font-display block max-w-[22ch] truncate text-[32px] leading-[0.95] sm:text-[40px] md:text-[46px]"
        />
      </div>

      <div className="flex items-center gap-5">
        <dl className="flex items-center gap-5 text-sm">
          <Stat label="Columns" value={stats.columns} />
          <Stat label="Tasks" value={stats.total} />
          <Stat label="Complete" value={stats.complete} />
        </dl>
        <ProgressRing ratio={stats.ratio} label={`${percent}%`} />
        <ConfirmButton onConfirm={onDelete} confirmLabel="Delete board?" title="Delete board">
          <Trash2Icon className="size-3.5" />
          <span className="hidden sm:inline">Delete</span>
        </ConfirmButton>
      </div>
    </header>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col items-end leading-none">
      <dd className="font-display text-2xl tabular-nums">{value}</dd>
      <dt className="mt-1 text-[10.5px] tracking-[0.14em] text-muted-foreground uppercase">{label}</dt>
    </div>
  )
}

function ProgressRing({ ratio, label }: { ratio: number; label: string }) {
  const size = 44
  const stroke = 3
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" title={`${label} complete`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-foreground/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          className={cn("transition-[stroke-dashoffset] duration-700 ease-out-expo", ratio === 1 ? "text-success" : "text-brass")}
        />
      </svg>
      <span className="absolute font-mono text-[10px] tabular-nums">{label}</span>
    </div>
  )
}
