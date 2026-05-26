import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { nanoid } from 'nanoid'
import type { Block, BlockType, HabitData, Note } from './types'

const DEFAULT_HABITS = [
  { id: nanoid(), name: 'Interview Prep' },
  { id: nanoid(), name: '70g Protein' },
  { id: nanoid(), name: '10k steps' },
]

function makeHabitData(): HabitData {
  return {
    habits: DEFAULT_HABITS.map(h => ({ ...h, id: nanoid() })),
    completions: {},
    view: 'daily',
    monthOffset: 0,
  }
}

function makeBlock(type: BlockType): Block {
  const base: Block = { id: nanoid(), type, content: '' }
  if (type === 'habit') base.habitData = makeHabitData()
  if (type === 'todo') base.checked = false
  return base
}

const WELCOME_NOTE: Note = {
  id: nanoid(),
  title: 'Getting Started',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  blocks: [
    { id: nanoid(), type: 'heading1', content: 'Getting Started' },
    { id: nanoid(), type: 'text', content: 'Welcome to Noteflow — a minimal, keyboard-first note editor.' },
    { id: nanoid(), type: 'text', content: 'Type / anywhere to open the command menu and insert any block type.' },
    { id: nanoid(), type: 'divider', content: '' },
    { id: nanoid(), type: 'heading2', content: 'Available Blocks' },
    { id: nanoid(), type: 'bullet', content: 'Headings (H1, H2, H3)' },
    { id: nanoid(), type: 'bullet', content: 'Text, Bold Text' },
    { id: nanoid(), type: 'bullet', content: 'To-do, Bullet List, Numbered List' },
    { id: nanoid(), type: 'bullet', content: 'Quote, Divider' },
    { id: nanoid(), type: 'bullet', content: 'Habit Tracker ✦' },
    { id: nanoid(), type: 'text', content: '' },
  ],
}

interface AppStore {
  notes: Note[]
  activeNoteId: string
  createNote: () => void
  deleteNote: (id: string) => void
  setActiveNote: (id: string) => void
  updateNoteTitle: (noteId: string, title: string) => void
  addBlock: (noteId: string, afterBlockId: string | null, type?: BlockType) => string
  updateBlock: (noteId: string, blockId: string, updates: Partial<Block>) => void
  deleteBlock: (noteId: string, blockId: string) => void
  changeBlockType: (noteId: string, blockId: string, type: BlockType) => void
  toggleHabit: (noteId: string, blockId: string, habitId: string, date: string) => void
  addHabit: (noteId: string, blockId: string, name: string) => void
  removeHabit: (noteId: string, blockId: string, habitId: string) => void
  setHabitView: (noteId: string, blockId: string, view: 'daily' | 'monthly') => void
  setHabitMonthOffset: (noteId: string, blockId: string, offset: number) => void
}

export const useStore = create<AppStore>()(
  persist(
    (set, get) => ({
      notes: [WELCOME_NOTE],
      activeNoteId: WELCOME_NOTE.id,

      createNote: () => {
        const note: Note = {
          id: nanoid(),
          title: 'Untitled',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          blocks: [
            { id: nanoid(), type: 'heading1', content: 'Untitled' },
            { id: nanoid(), type: 'text', content: '' },
          ],
        }
        set(s => ({ notes: [note, ...s.notes], activeNoteId: note.id }))
      },

      deleteNote: (id) => {
        const { notes, activeNoteId } = get()
        const remaining = notes.filter(n => n.id !== id)
        const newActive = remaining.length > 0
          ? (activeNoteId === id ? remaining[0].id : activeNoteId)
          : (() => {
              const fresh: Note = {
                id: nanoid(), title: 'Untitled', createdAt: Date.now(), updatedAt: Date.now(),
                blocks: [{ id: nanoid(), type: 'heading1', content: 'Untitled' }, { id: nanoid(), type: 'text', content: '' }],
              }
              remaining.push(fresh)
              return fresh.id
            })()
        set({ notes: remaining, activeNoteId: newActive })
      },

      setActiveNote: (id) => set({ activeNoteId: id }),

      updateNoteTitle: (noteId, title) => {
        set(s => ({
          notes: s.notes.map(n =>
            n.id === noteId ? { ...n, title, updatedAt: Date.now() } : n
          ),
        }))
      },

      addBlock: (noteId, afterBlockId, type = 'text') => {
        const newBlock = makeBlock(type)
        set(s => ({
          notes: s.notes.map(n => {
            if (n.id !== noteId) return n
            const blocks = [...n.blocks]
            const idx = afterBlockId ? blocks.findIndex(b => b.id === afterBlockId) : blocks.length - 1
            blocks.splice(idx + 1, 0, newBlock)
            return { ...n, blocks, updatedAt: Date.now() }
          }),
        }))
        return newBlock.id
      },

      updateBlock: (noteId, blockId, updates) => {
        set(s => ({
          notes: s.notes.map(n => {
            if (n.id !== noteId) return n
            return {
              ...n,
              updatedAt: Date.now(),
              blocks: n.blocks.map(b => b.id === blockId ? { ...b, ...updates } : b),
            }
          }),
        }))
      },

      deleteBlock: (noteId, blockId) => {
        set(s => ({
          notes: s.notes.map(n => {
            if (n.id !== noteId) return n
            const blocks = n.blocks.filter(b => b.id !== blockId)
            return { ...n, blocks: blocks.length ? blocks : [makeBlock('text')], updatedAt: Date.now() }
          }),
        }))
      },

      changeBlockType: (noteId, blockId, type) => {
        set(s => ({
          notes: s.notes.map(n => {
            if (n.id !== noteId) return n
            return {
              ...n,
              updatedAt: Date.now(),
              blocks: n.blocks.map(b => {
                if (b.id !== blockId) return b
                const updated: Block = { ...b, type, content: '' }
                if (type === 'habit') updated.habitData = makeHabitData()
                else delete updated.habitData
                if (type === 'todo') updated.checked = false
                else delete updated.checked
                return updated
              }),
            }
          }),
        }))
      },

      toggleHabit: (noteId, blockId, habitId, date) => {
        set(s => ({
          notes: s.notes.map(n => {
            if (n.id !== noteId) return n
            return {
              ...n,
              blocks: n.blocks.map(b => {
                if (b.id !== blockId || !b.habitData) return b
                const completions = { ...b.habitData.completions }
                const day = completions[date] ?? []
                completions[date] = day.includes(habitId)
                  ? day.filter(id => id !== habitId)
                  : [...day, habitId]
                return { ...b, habitData: { ...b.habitData, completions } }
              }),
            }
          }),
        }))
      },

      addHabit: (noteId, blockId, name) => {
        const newHabit = { id: nanoid(), name }
        set(s => ({
          notes: s.notes.map(n => {
            if (n.id !== noteId) return n
            return {
              ...n,
              blocks: n.blocks.map(b => {
                if (b.id !== blockId || !b.habitData) return b
                return { ...b, habitData: { ...b.habitData, habits: [...b.habitData.habits, newHabit] } }
              }),
            }
          }),
        }))
      },

      removeHabit: (noteId, blockId, habitId) => {
        set(s => ({
          notes: s.notes.map(n => {
            if (n.id !== noteId) return n
            return {
              ...n,
              blocks: n.blocks.map(b => {
                if (b.id !== blockId || !b.habitData) return b
                return { ...b, habitData: { ...b.habitData, habits: b.habitData.habits.filter(h => h.id !== habitId) } }
              }),
            }
          }),
        }))
      },

      setHabitView: (noteId, blockId, view) => {
        set(s => ({
          notes: s.notes.map(n => {
            if (n.id !== noteId) return n
            return {
              ...n,
              blocks: n.blocks.map(b => {
                if (b.id !== blockId || !b.habitData) return b
                return { ...b, habitData: { ...b.habitData, view } }
              }),
            }
          }),
        }))
      },

      setHabitMonthOffset: (noteId, blockId, offset) => {
        set(s => ({
          notes: s.notes.map(n => {
            if (n.id !== noteId) return n
            return {
              ...n,
              blocks: n.blocks.map(b => {
                if (b.id !== blockId || !b.habitData) return b
                return { ...b, habitData: { ...b.habitData, monthOffset: offset } }
              }),
            }
          }),
        }))
      },
    }),
    { name: 'noteflow-storage' }
  )
)
