import * as React from "react"

import { uid } from "@/lib/id"
import { loadState, saveState, STORAGE_KEY } from "@/lib/storage"
import type { AppState, Board, Column, Subtask, Task } from "@/lib/types"

type Action =
  | { type: "hydrate"; state: AppState }
  | { type: "board/create"; name: string }
  | { type: "board/rename"; boardId: string; name: string }
  | { type: "board/delete"; boardId: string }
  | { type: "board/select"; boardId: string }
  | { type: "board/setColumns"; boardId: string; columns: Column[] }
  | { type: "column/add"; boardId: string; title: string }
  | { type: "column/rename"; boardId: string; columnId: string; title: string }
  | { type: "column/delete"; boardId: string; columnId: string }
  | { type: "column/move"; boardId: string; from: number; to: number }
  | { type: "task/add"; boardId: string; columnId: string; title: string }
  | { type: "task/update"; boardId: string; taskId: string; patch: Partial<Omit<Task, "id" | "subtasks">> }
  | { type: "task/delete"; boardId: string; taskId: string }
  | { type: "task/move"; boardId: string; taskId: string; toColumnId: string; toIndex: number }
  | { type: "subtask/add"; boardId: string; taskId: string; title: string }
  | { type: "subtask/update"; boardId: string; taskId: string; subtaskId: string; patch: Partial<Omit<Subtask, "id">> }
  | { type: "subtask/delete"; boardId: string; taskId: string; subtaskId: string }
  | { type: "subtask/move"; boardId: string; taskId: string; from: number; to: number }

function arrayMove<T>(items: T[], from: number, to: number): T[] {
  const next = items.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

function updateBoard(state: AppState, boardId: string, fn: (board: Board) => Board): AppState {
  return {
    ...state,
    boards: state.boards.map((b) => (b.id === boardId ? fn(b) : b)),
  }
}

function updateColumn(board: Board, columnId: string, fn: (column: Column) => Column): Board {
  return {
    ...board,
    columns: board.columns.map((c) => (c.id === columnId ? fn(c) : c)),
  }
}

function updateTask(board: Board, taskId: string, fn: (task: Task) => Task): Board {
  return {
    ...board,
    columns: board.columns.map((c) =>
      c.tasks.some((t) => t.id === taskId)
        ? { ...c, tasks: c.tasks.map((t) => (t.id === taskId ? fn(t) : t)) }
        : c
    ),
  }
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "hydrate":
      return action.state

    case "board/create": {
      const board: Board = {
        id: uid("b"),
        name: action.name,
        columns: [],
        createdAt: Date.now(),
      }
      return { ...state, boards: [...state.boards, board], activeBoardId: board.id }
    }

    case "board/rename":
      return updateBoard(state, action.boardId, (b) => ({ ...b, name: action.name }))

    case "board/delete": {
      const boards = state.boards.filter((b) => b.id !== action.boardId)
      const activeBoardId =
        state.activeBoardId === action.boardId ? (boards[0]?.id ?? null) : state.activeBoardId
      return { ...state, boards, activeBoardId }
    }

    case "board/select":
      return { ...state, activeBoardId: action.boardId }

    case "board/setColumns":
      return updateBoard(state, action.boardId, (b) => ({ ...b, columns: action.columns }))

    case "column/add":
      return updateBoard(state, action.boardId, (b) => ({
        ...b,
        columns: [...b.columns, { id: uid("c"), title: action.title, tasks: [] }],
      }))

    case "column/rename":
      return updateBoard(state, action.boardId, (b) =>
        updateColumn(b, action.columnId, (c) => ({ ...c, title: action.title }))
      )

    case "column/delete":
      return updateBoard(state, action.boardId, (b) => ({
        ...b,
        columns: b.columns.filter((c) => c.id !== action.columnId),
      }))

    case "column/move":
      return updateBoard(state, action.boardId, (b) => ({
        ...b,
        columns: arrayMove(b.columns, action.from, action.to),
      }))

    case "task/add":
      return updateBoard(state, action.boardId, (b) =>
        updateColumn(b, action.columnId, (c) => ({
          ...c,
          tasks: [
            ...c.tasks,
            {
              id: uid("t"),
              title: action.title,
              notes: "",
              done: false,
              subtasks: [],
              createdAt: Date.now(),
            },
          ],
        }))
      )

    case "task/update":
      return updateBoard(state, action.boardId, (b) =>
        updateTask(b, action.taskId, (t) => ({ ...t, ...action.patch }))
      )

    case "task/delete":
      return updateBoard(state, action.boardId, (b) => ({
        ...b,
        columns: b.columns.map((c) => ({
          ...c,
          tasks: c.tasks.filter((t) => t.id !== action.taskId),
        })),
      }))

    case "task/move":
      return updateBoard(state, action.boardId, (b) => {
        let moving: Task | undefined
        const stripped = b.columns.map((c) => {
          const found = c.tasks.find((t) => t.id === action.taskId)
          if (!found) return c
          moving = found
          return { ...c, tasks: c.tasks.filter((t) => t.id !== action.taskId) }
        })
        if (!moving) return b
        const task = moving
        return {
          ...b,
          columns: stripped.map((c) => {
            if (c.id !== action.toColumnId) return c
            const tasks = c.tasks.slice()
            const index = Math.max(0, Math.min(action.toIndex, tasks.length))
            tasks.splice(index, 0, task)
            return { ...c, tasks }
          }),
        }
      })

    case "subtask/add":
      return updateBoard(state, action.boardId, (b) =>
        updateTask(b, action.taskId, (t) => ({
          ...t,
          subtasks: [...t.subtasks, { id: uid("s"), title: action.title, done: false }],
        }))
      )

    case "subtask/update":
      return updateBoard(state, action.boardId, (b) =>
        updateTask(b, action.taskId, (t) => ({
          ...t,
          subtasks: t.subtasks.map((s) =>
            s.id === action.subtaskId ? { ...s, ...action.patch } : s
          ),
        }))
      )

    case "subtask/delete":
      return updateBoard(state, action.boardId, (b) =>
        updateTask(b, action.taskId, (t) => ({
          ...t,
          subtasks: t.subtasks.filter((s) => s.id !== action.subtaskId),
        }))
      )

    case "subtask/move":
      return updateBoard(state, action.boardId, (b) =>
        updateTask(b, action.taskId, (t) => ({
          ...t,
          subtasks: arrayMove(t.subtasks, action.from, action.to),
        }))
      )

    default:
      return state
  }
}

type BoardsContextValue = {
  state: AppState
  dispatch: React.Dispatch<Action>
}

const BoardsContext = React.createContext<BoardsContextValue | null>(null)

export function BoardsProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = React.useReducer(reducer, undefined, loadState)

  // Persist on every change.
  React.useEffect(() => {
    saveState(state)
  }, [state])

  // Keep multiple tabs in sync.
  React.useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== STORAGE_KEY) return
      dispatch({ type: "hydrate", state: loadState() })
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const value = React.useMemo(() => ({ state, dispatch }), [state])
  return <BoardsContext.Provider value={value}>{children}</BoardsContext.Provider>
}

export function useBoards() {
  const ctx = React.useContext(BoardsContext)
  if (!ctx) throw new Error("useBoards must be used within BoardsProvider")
  return ctx
}

export type { Action as BoardsAction }
