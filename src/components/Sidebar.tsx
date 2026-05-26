import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../store'
import type { Note } from '../types'
import clsx from 'clsx'

function NoteItem({ note, isActive }: { note: Note; isActive: boolean }) {
  const { setActiveNote, deleteNote } = useStore()
  const [hovered, setHovered] = useState(false)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -8 }}
      transition={{ duration: 0.15 }}
      className={clsx(
        'group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer text-sm transition-colors duration-100',
        isActive
          ? 'bg-[#1e1e1e] text-white'
          : 'text-[#888] hover:bg-[#161616] hover:text-[#ccc]'
      )}
      onClick={() => setActiveNote(note.id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <span className="flex items-center gap-2 truncate min-w-0">
        <span className="text-xs opacity-40">◻</span>
        <span className="truncate">{note.title || 'Untitled'}</span>
      </span>
      <AnimatePresence>
        {hovered && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            className="flex-shrink-0 ml-1 p-0.5 rounded text-[#555] hover:text-[#888] hover:bg-[#252525] transition-colors"
            onClick={e => {
              e.stopPropagation()
              deleteNote(note.id)
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function Sidebar() {
  const { notes, activeNoteId, createNote } = useStore()

  return (
    <aside className="w-56 flex-shrink-0 border-r border-[#1a1a1a] flex flex-col h-full bg-[#0d0d0d]">
      <div className="px-3 pt-4 pb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-[#444] uppercase tracking-widest">Notes</span>
        <button
          onClick={createNote}
          className="p-1 rounded text-[#444] hover:text-[#888] hover:bg-[#1a1a1a] transition-colors"
          title="New note"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-0.5">
        <AnimatePresence initial={false}>
          {notes.map(note => (
            <NoteItem key={note.id} note={note} isActive={note.id === activeNoteId} />
          ))}
        </AnimatePresence>

        {notes.length === 0 && (
          <p className="text-center text-xs text-[#333] py-8">No notes yet</p>
        )}
      </div>

      <div className="px-3 py-3 border-t border-[#1a1a1a]">
        <button
          onClick={createNote}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-[#444] hover:text-[#777] hover:bg-[#161616] transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New page
        </button>
      </div>
    </aside>
  )
}
