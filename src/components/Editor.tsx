import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '../store'
import type { Block, BlockType, Note } from '../types'
import SlashMenu from './SlashMenu'
import HabitBlock from './blocks/HabitBlock'
import clsx from 'clsx'

// Auto-resize a textarea to fit its content
function autoResize(el: HTMLTextAreaElement) {
  el.style.height = 'auto'
  el.style.height = el.scrollHeight + 'px'
}

interface BlockInputProps {
  block: Block
  index: number
  listNumber?: number
  noteId: string
  isFocused: boolean
  onFocus: () => void
  onBlur: () => void
  onChange: (value: string) => void
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void
  inputRef: (el: HTMLTextAreaElement | null) => void
}

function BlockInput({ block, listNumber = 1, noteId, isFocused, onFocus, onBlur, onChange, onKeyDown, inputRef }: BlockInputProps) {
  const localRef = useRef<HTMLTextAreaElement | null>(null)
  const { updateBlock } = useStore()

  useEffect(() => {
    if (localRef.current) autoResize(localRef.current)
  }, [block.content])

  const setRef = (el: HTMLTextAreaElement | null) => {
    localRef.current = el
    inputRef(el)
  }

  const placeholder = getPlaceholder(block.type, isFocused)

  const sharedProps = {
    ref: setRef,
    value: block.content,
    placeholder,
    className: clsx('block-input', getInputClass(block.type)),
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      autoResize(e.target)
      onChange(e.target.value)
    },
    onKeyDown,
    onFocus,
    onBlur,
    rows: 1,
  }

  if (block.type === 'todo') {
    return (
      <div className="flex items-start gap-3 py-0.5">
        <button
          className="mt-1 flex-shrink-0"
          onClick={() => updateBlock(noteId, block.id, { checked: !block.checked })}
        >
          <motion.div
            className={clsx(
              'w-4 h-4 rounded border transition-colors duration-150',
              block.checked ? 'bg-[#3b82f6] border-[#3b82f6]' : 'border-[#3a3a3a]'
            )}
            whileTap={{ scale: 0.85 }}
          >
            <AnimatePresence>
              {block.checked && (
                <motion.svg
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  width="16" height="16" viewBox="0 0 16 16" fill="none"
                >
                  <polyline points="3,8 6.5,11.5 13,5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </motion.svg>
              )}
            </AnimatePresence>
          </motion.div>
        </button>
        <textarea
          {...sharedProps}
          className={clsx(sharedProps.className, block.checked && 'line-through text-[#444]')}
        />
      </div>
    )
  }

  if (block.type === 'bullet') {
    return (
      <div className="flex items-start gap-3 py-0.5">
        <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-[#444]" />
        <textarea {...sharedProps} />
      </div>
    )
  }

  if (block.type === 'numbered') {
    return (
      <div className="flex items-start gap-3 py-0.5">
        <span className="mt-0.5 flex-shrink-0 text-sm text-[#555] min-w-[20px] text-right">{listNumber}.</span>
        <textarea {...sharedProps} />
      </div>
    )
  }

  if (block.type === 'quote') {
    return (
      <div className="flex items-stretch gap-3 py-0.5">
        <div className="w-0.5 rounded-full bg-[#333] flex-shrink-0" />
        <textarea {...sharedProps} />
      </div>
    )
  }

  return <textarea {...sharedProps} />
}

function getInputClass(type: BlockType): string {
  switch (type) {
    case 'heading1': return 'text-3xl font-bold text-[#f0f0f0] leading-tight py-1'
    case 'heading2': return 'text-2xl font-semibold text-[#e8e8e8] leading-tight py-0.5'
    case 'heading3': return 'text-xl font-semibold text-[#e0e0e0] leading-tight py-0.5'
    case 'bold': return 'text-base font-semibold text-[#e8e8e8]'
    case 'todo': return 'text-base text-[#d0d0d0]'
    case 'bullet': return 'text-base text-[#d0d0d0]'
    case 'numbered': return 'text-base text-[#d0d0d0]'
    case 'quote': return 'text-base italic text-[#888]'
    default: return 'text-base text-[#d0d0d0]'
  }
}

function getPlaceholder(type: BlockType, focused: boolean): string {
  if (!focused) return ''
  switch (type) {
    case 'heading1': return 'Heading 1'
    case 'heading2': return 'Heading 2'
    case 'heading3': return 'Heading 3'
    case 'bold': return 'Bold text...'
    case 'todo': return 'To-do...'
    case 'bullet': return 'List item...'
    case 'numbered': return 'List item...'
    case 'quote': return 'Quote...'
    default: return "Type '/' for commands..."
  }
}

interface Props {
  note: Note
}

export default function Editor({ note }: Props) {
  const { updateBlock, addBlock, deleteBlock, changeBlockType, updateNoteTitle } = useStore()
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null)
  const [slashState, setSlashState] = useState<{ blockId: string; query: string } | null>(null)
  const inputRefs = useRef<Record<string, HTMLTextAreaElement | null>>({})
  const slashAnchorRef = useRef<HTMLElement | null>(null)

  // Focus first block on note change
  useEffect(() => {
    const firstBlock = note.blocks[0]
    if (firstBlock) {
      setFocusedBlockId(firstBlock.id)
      setTimeout(() => {
        const el = inputRefs.current[firstBlock.id]
        el?.focus()
        el?.setSelectionRange(el.value.length, el.value.length)
      }, 50)
    }
    setSlashState(null)
  }, [note.id])

  const focusBlock = useCallback((blockId: string, position: 'start' | 'end' = 'end') => {
    setFocusedBlockId(blockId)
    setTimeout(() => {
      const el = inputRefs.current[blockId]
      if (!el) return
      el.focus()
      const pos = position === 'end' ? el.value.length : 0
      el.setSelectionRange(pos, pos)
    }, 20)
  }, [])

  const handleChange = useCallback((block: Block, value: string) => {
    // Heading 1 doubles as note title
    if (block.type === 'heading1' && note.blocks[0]?.id === block.id) {
      updateNoteTitle(note.id, value)
    }
    updateBlock(note.id, block.id, { content: value })

    // Slash menu trigger
    if (value.startsWith('/')) {
      const query = value.slice(1)
      slashAnchorRef.current = inputRefs.current[block.id]
      setSlashState({ blockId: block.id, query })
    } else {
      if (slashState?.blockId === block.id) setSlashState(null)
    }
  }, [note.id, note.blocks, updateBlock, updateNoteTitle, slashState])

  const handleKeyDown = useCallback((block: Block, e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const blocks = note.blocks
    const idx = blocks.findIndex(b => b.id === block.id)

    if (slashState && slashState.blockId === block.id) {
      // Arrow keys / Enter / Escape are handled by SlashMenu, but we still need to handle
      // Escape here to close without losing focus
      if (e.key === 'Escape') {
        setSlashState(null)
        return
      }
      // Don't interfere with slash menu's keydown capture
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter') {
        e.preventDefault()
        return
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const newId = addBlock(note.id, block.id, getDefaultNextType(block.type))
      focusBlock(newId, 'start')
    }

    if (e.key === 'Backspace' && block.content === '') {
      e.preventDefault()
      if (blocks.length === 1) return
      const prevBlock = blocks[idx - 1]
      deleteBlock(note.id, block.id)
      if (prevBlock) focusBlock(prevBlock.id, 'end')
    }

    if (e.key === 'ArrowUp' && !slashState) {
      const ta = e.currentTarget
      const lineHeight = parseFloat(window.getComputedStyle(ta).lineHeight) || 24
      const isSingleLine = Math.round(ta.clientHeight / lineHeight) <= 1
      if (isSingleLine || ta.selectionStart === 0) {
        e.preventDefault()
        const prev = blocks[idx - 1]
        if (prev && prev.type !== 'divider' && prev.type !== 'habit') focusBlock(prev.id, 'end')
      }
    }

    if (e.key === 'ArrowDown' && !slashState) {
      const ta = e.currentTarget
      const lineHeight = parseFloat(window.getComputedStyle(ta).lineHeight) || 24
      const isSingleLine = Math.round(ta.clientHeight / lineHeight) <= 1
      if (isSingleLine || ta.selectionStart === ta.value.length) {
        e.preventDefault()
        const next = blocks[idx + 1]
        if (next && next.type !== 'divider' && next.type !== 'habit') focusBlock(next.id, 'start')
      }
    }
  }, [note.id, note.blocks, addBlock, deleteBlock, focusBlock, slashState])

  const handleSlashSelect = useCallback((type: BlockType) => {
    if (!slashState) return
    const { blockId } = slashState
    changeBlockType(note.id, blockId, type)
    setSlashState(null)
    if (type !== 'divider' && type !== 'habit') {
      focusBlock(blockId, 'start')
    }
  }, [note.id, slashState, changeBlockType, focusBlock])

  return (
    <div className="min-h-full max-w-3xl mx-auto px-16 py-16">
      {/* Blocks */}
      <AnimatePresence initial={false}>
        {note.blocks.map((block, index) => {
          // Compute 1-based number for consecutive numbered blocks
          let listNumber = 1
          if (block.type === 'numbered') {
            for (let i = index - 1; i >= 0; i--) {
              if (note.blocks[i].type === 'numbered') listNumber++
              else break
            }
          }

          return (
          <motion.div
            key={block.id}
            layout
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className={clsx(
              'group relative',
              block.type !== 'heading1' && 'mt-0.5'
            )}
          >
            {/* Drag handle (decorative) */}
            {block.type !== 'divider' && block.type !== 'habit' && (
              <div className="absolute -left-8 top-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                <button
                  onClick={() => addBlock(note.id, block.id)}
                  className="p-1 rounded text-[#333] hover:text-[#555] hover:bg-[#1a1a1a] transition-colors"
                  title="Add block below"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>
              </div>
            )}

            {/* Block content */}
            {block.type === 'divider' ? (
              <div className="py-3 relative group/divider flex items-center gap-2">
                <div className="flex-1 border-t border-[#1e1e1e]" />
                <button
                  onClick={() => deleteBlock(note.id, block.id)}
                  className="opacity-0 group-hover/divider:opacity-100 transition-opacity flex-shrink-0 p-1 rounded text-[#333] hover:text-[#888] hover:bg-[#1a1a1a]"
                  title="Delete divider"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
                <div className="flex-1 border-t border-[#1e1e1e]" />
              </div>
            ) : block.type === 'habit' && block.habitData ? (
              <div className="relative group/habit">
                <HabitBlock noteId={note.id} blockId={block.id} data={block.habitData} />
                <button
                  onClick={() => deleteBlock(note.id, block.id)}
                  className="absolute top-3 right-3 opacity-0 group-hover/habit:opacity-100 transition-opacity p-1 rounded text-[#333] hover:text-[#888] hover:bg-[#252525]"
                  title="Delete habit block"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            ) : (
              <BlockInput
                block={block}
                index={index}
                listNumber={listNumber}
                noteId={note.id}
                isFocused={focusedBlockId === block.id}
                onFocus={() => setFocusedBlockId(block.id)}
                onChange={value => handleChange(block, value)}
                onKeyDown={e => handleKeyDown(block, e)}
                inputRef={el => {
                  if (el) {
                    inputRefs.current[block.id] = el
                  } else {
                    delete inputRefs.current[block.id]
                  }
                }}
                onBlur={() => {
                  // Close slash menu if focus leaves the block that triggered it.
                  // Use a timeout so clicks ON the slash menu don't immediately close it.
                  setTimeout(() => {
                    setSlashState(s => (s?.blockId === block.id ? null : s))
                  }, 150)
                }}
              />
            )}
          </motion.div>
          )
        })}
      </AnimatePresence>

      {/* Click below blocks to add */}
      <div
        className="min-h-32 cursor-text"
        onClick={() => {
          const last = note.blocks[note.blocks.length - 1]
          if (last && last.type !== 'divider' && last.type !== 'habit') {
            focusBlock(last.id, 'end')
          } else {
            const newId = addBlock(note.id, note.blocks[note.blocks.length - 1]?.id ?? null)
            focusBlock(newId, 'start')
          }
        }}
      />

      {/* Slash menu portal */}
      <AnimatePresence>
        {slashState && (
          <SlashMenu
            query={slashState.query}
            anchorRef={slashAnchorRef}
            onSelect={handleSlashSelect}
            onClose={() => setSlashState(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function getDefaultNextType(current: BlockType): BlockType {
  switch (current) {
    case 'todo': return 'todo'
    case 'bullet': return 'bullet'
    case 'numbered': return 'numbered'
    default: return 'text'
  }
}
