import type { Board, Column, Task } from "./types"

/**
 * A task counts as completed only when the user marked it done
 * AND every one of its subtasks is done.
 */
export function isTaskComplete(task: Task): boolean {
  return task.done && task.subtasks.every((s) => s.done)
}

export function subtaskProgress(task: Task): {
  done: number
  total: number
  ratio: number
} {
  const total = task.subtasks.length
  const done = task.subtasks.filter((s) => s.done).length
  return { done, total, ratio: total === 0 ? 0 : done / total }
}

export function columnStats(column: Column) {
  const total = column.tasks.length
  const complete = column.tasks.filter(isTaskComplete).length
  return { total, complete }
}

export function boardStats(board: Board) {
  let total = 0
  let complete = 0
  for (const column of board.columns) {
    const stats = columnStats(column)
    total += stats.total
    complete += stats.complete
  }
  return {
    total,
    complete,
    ratio: total === 0 ? 0 : complete / total,
    columns: board.columns.length,
  }
}

export function findTask(
  board: Board,
  taskId: string
): { task: Task; column: Column } | null {
  for (const column of board.columns) {
    const task = column.tasks.find((t) => t.id === taskId)
    if (task) return { task, column }
  }
  return null
}
