import { uid } from "./id"
import type { AppState, Board, Subtask, Task } from "./types"

export const STORAGE_KEY = "folio.state.v1"

function makeSubtask(title: string, done = false): Subtask {
  return { id: uid("s"), title, done }
}

function makeTask(
  title: string,
  options: Partial<Omit<Task, "id" | "title">> = {}
): Task {
  return {
    id: uid("t"),
    title,
    notes: options.notes ?? "",
    done: options.done ?? false,
    subtasks: options.subtasks ?? [],
    createdAt: options.createdAt ?? Date.now(),
  }
}

/** A small, self-explanatory board for the very first visit. */
export function seedState(): AppState {
  const now = Date.now()
  const board: Board = {
    id: uid("b"),
    name: "Welcome to My-todo-app",
    createdAt: now,
    columns: [
      {
        id: uid("c"),
        title: "Backlog",
        tasks: [
          makeTask("Drag this card into another column", {
            notes:
              "Grab anywhere on the card. A striped slot previews exactly where it will land.",
            createdAt: now - 4000,
          }),
          makeTask("Reorder columns by dragging their header", {
            createdAt: now - 3000,
          }),
        ],
      },
      {
        id: uid("c"),
        title: "In progress",
        tasks: [
          makeTask("Open a card and add subtasks", {
            notes:
              "A task is complete only when every subtask is checked and the task itself is marked done.",
            subtasks: [
              makeSubtask("Click the card to open it", true),
              makeSubtask("Add a subtask with the field at the bottom"),
              makeSubtask("Reorder subtasks by dragging"),
            ],
            createdAt: now - 2000,
          }),
        ],
      },
      {
        id: uid("c"),
        title: "Done",
        tasks: [
          makeTask("Everything lives in your browser", {
            notes:
              "No account, no server. Data is saved to localStorage on every change.",
            done: true,
            subtasks: [makeSubtask("Refresh the page: it is still here", true)],
            createdAt: now - 1000,
          }),
        ],
      },
    ],
  }

  return { version: 1, boards: [board], activeBoardId: board.id }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isState(value: unknown): value is AppState {
  return (
    isRecord(value) &&
    value.version === 1 &&
    Array.isArray(value.boards) &&
    "activeBoardId" in value
  )
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedState()
    const parsed: unknown = JSON.parse(raw)
    if (isState(parsed)) return parsed
  } catch {
    // Corrupt or unavailable storage: start fresh rather than crash.
  }
  return seedState()
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Quota exceeded or storage disabled: nothing sensible to do here.
  }
}
