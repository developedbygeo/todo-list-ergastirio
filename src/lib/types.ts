export type Subtask = {
  id: string
  title: string
  done: boolean
}

export type Task = {
  id: string
  title: string
  notes: string
  /** The user has explicitly marked the task as done. */
  done: boolean
  subtasks: Subtask[]
  createdAt: number
}

export type Column = {
  id: string
  title: string
  tasks: Task[]
}

export type Board = {
  id: string
  name: string
  columns: Column[]
  createdAt: number
}

export type AppState = {
  version: 1
  boards: Board[]
  activeBoardId: string | null
}
