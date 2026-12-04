import * as React from "react"

import { BoardView } from "@/components/board/board-view"
import { Composer } from "@/components/board/composer"
import { MenuButton, Sidebar } from "@/components/board/sidebar"
import { BoardsProvider, useBoards } from "@/store/boards"

export function App() {
  return (
    <BoardsProvider>
      <Shell />
    </BoardsProvider>
  )
}

function Shell() {
  const { state, dispatch } = useBoards()
  const [menuOpen, setMenuOpen] = React.useState(false)

  const board =
    state.boards.find((b) => b.id === state.activeBoardId) ?? state.boards[0] ?? null

  return (
    <div className="flex h-svh overflow-hidden">
      <Sidebar
        boards={state.boards}
        activeBoardId={board?.id ?? null}
        onSelect={(boardId) => dispatch({ type: "board/select", boardId })}
        onCreate={(name) => dispatch({ type: "board/create", name })}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <main className="relative flex min-w-0 flex-1 flex-col">
        <div className="absolute top-4 left-3 z-10 md:hidden">
          <MenuButton onClick={() => setMenuOpen(true)} />
        </div>

        {board ? (
          <BoardView key={board.id} board={board} />
        ) : (
          <EmptyState onCreate={(name) => dispatch({ type: "board/create", name })} />
        )}
      </main>
    </div>
  )
}

function EmptyState({ onCreate }: { onCreate: (name: string) => void }) {
  return (
    <div className="grid h-full place-items-center px-6">
      <div className="animate-rise w-full max-w-md text-center">
        <p className="text-[11px] font-medium tracking-[0.2em] text-muted-foreground uppercase">
          Nothing here yet
        </p>
        <h1 className="font-display mt-3 text-[52px] leading-[0.95]">
          Start a <em className="text-brass">board</em>.
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Boards hold columns, columns hold tasks, tasks hold subtasks. Everything is saved in this
          browser.
        </p>
        <div className="mx-auto mt-8 max-w-xs">
          <Composer
            label="Create a board"
            placeholder="Board name"
            onSubmit={onCreate}
            keepOpen={false}
            autoFocus
            buttonClassName="justify-center rounded-xl border border-dashed border-foreground/20 py-3 hover:border-brass/60"
          />
        </div>
      </div>
    </div>
  )
}

export default App
