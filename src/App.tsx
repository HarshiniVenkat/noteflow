import { useStore } from './store'
import Sidebar from './components/Sidebar'
import Editor from './components/Editor'

export default function App() {
  const { notes, activeNoteId } = useStore()
  const activeNote = notes.find(n => n.id === activeNoteId) ?? notes[0]

  return (
    <div className="flex h-screen overflow-hidden bg-[#0a0a0a]">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        {activeNote ? (
          <Editor note={activeNote} />
        ) : (
          <div className="flex items-center justify-center h-full text-[#333] text-sm select-none">
            Select or create a note
          </div>
        )}
      </main>
    </div>
  )
}
