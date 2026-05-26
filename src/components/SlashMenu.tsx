import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { BlockType, SlashCommand } from '../types'
import clsx from 'clsx'

const COMMANDS: SlashCommand[] = [
  { id: 'heading1', label: 'Heading 1', description: 'Large heading', icon: 'H1', keywords: ['h1', 'title', 'big'] },
  { id: 'heading2', label: 'Heading 2', description: 'Medium heading', icon: 'H2', keywords: ['h2', 'subtitle'] },
  { id: 'heading3', label: 'Heading 3', description: 'Small heading', icon: 'H3', keywords: ['h3', 'small'] },
  { id: 'text', label: 'Text', description: 'Plain paragraph', icon: '¶', keywords: ['paragraph', 'plain', 'normal'] },
  { id: 'bold', label: 'Bold Text', description: 'Emphasized text', icon: 'B', keywords: ['strong', 'emphasis'] },
  { id: 'todo', label: 'To-do', description: 'Checkbox list item', icon: '☐', keywords: ['check', 'checkbox', 'task'] },
  { id: 'bullet', label: 'Bullet List', description: 'Unordered list', icon: '•', keywords: ['ul', 'list', 'unordered'] },
  { id: 'numbered', label: 'Numbered List', description: 'Ordered list', icon: '1.', keywords: ['ol', 'ordered', 'number'] },
  { id: 'quote', label: 'Quote', description: 'Block quotation', icon: '"', keywords: ['blockquote', 'cite'] },
  { id: 'divider', label: 'Divider', description: 'Horizontal rule', icon: '—', keywords: ['hr', 'line', 'separator', 'rule'] },
  { id: 'habit', label: 'Habit Tracker', description: 'Interactive habit tracker', icon: '✦', keywords: ['tracker', 'daily', 'monthly', 'progress'] },
]

function fuzzyMatch(cmd: SlashCommand, query: string): boolean {
  if (!query) return true
  const q = query.toLowerCase()
  return (
    cmd.label.toLowerCase().includes(q) ||
    cmd.description.toLowerCase().includes(q) ||
    cmd.keywords.some(k => k.includes(q))
  )
}

interface Props {
  query: string
  anchorRef: React.RefObject<HTMLElement | null>
  onSelect: (type: BlockType) => void
  onClose: () => void
}

export default function SlashMenu({ query, anchorRef, onSelect, onClose }: Props) {
  const filtered = COMMANDS.filter(c => fuzzyMatch(c, query))
  const [selected, setSelected] = useState(0)
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  // Clamp selected so it never points past the end of filtered results
  const safeSelected = Math.min(selected, Math.max(0, filtered.length - 1))

  useEffect(() => {
    setSelected(0)
  }, [query])

  useEffect(() => {
    if (!anchorRef.current) return
    const rect = anchorRef.current.getBoundingClientRect()
    const menuH = 300
    const spaceBelow = window.innerHeight - rect.bottom
    const top = spaceBelow > menuH
      ? rect.bottom + 6
      : rect.top - menuH - 6
    setPos({ top, left: rect.left })
  }, [anchorRef])

  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelected(s => Math.min(s + 1, filtered.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelected(s => Math.max(s - 1, 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (filtered[safeSelected]) onSelect(filtered[safeSelected].id)
      } else if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handle, true)
    return () => window.removeEventListener('keydown', handle, true)
  }, [filtered, safeSelected, onSelect, onClose])

  useEffect(() => {
    const item = menuRef.current?.querySelector(`[data-idx="${safeSelected}"]`)
    item?.scrollIntoView({ block: 'nearest' })
  }, [safeSelected])

  return (
    <div
      ref={menuRef}
      style={{ top: pos.top, left: pos.left, position: 'fixed', zIndex: 9999, minWidth: 260, maxWidth: 320 }}
    >
      <motion.div
        initial={{ opacity: 0, y: 6, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 4, scale: 0.97 }}
        transition={{ duration: 0.12, ease: 'easeOut' }}
        className="rounded-xl border border-[#252525] bg-[#141414] shadow-2xl overflow-hidden"
      >
        <div className="px-3 py-2 border-b border-[#1e1e1e]">
          <p className="text-[10px] text-[#444] uppercase tracking-widest font-medium">Blocks</p>
        </div>

        <div className="overflow-y-auto max-h-72 py-1">
          {filtered.length === 0 && (
            <p className="px-3 py-3 text-sm text-[#444]">No results for "{query}"</p>
          )}
          {filtered.map((cmd, i) => (
            <button
              key={cmd.id}
              data-idx={i}
              className={clsx(
                'w-full flex items-center gap-3 px-3 py-2 text-left transition-colors duration-75',
                i === safeSelected ? 'bg-[#1e1e1e]' : 'hover:bg-[#181818]'
              )}
              onMouseEnter={() => setSelected(i)}
              onClick={() => onSelect(cmd.id)}
            >
              <span className={clsx(
                'flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold',
                i === safeSelected ? 'bg-[#2a2a2a] text-[#aaa]' : 'bg-[#1a1a1a] text-[#555]'
              )}>
                {cmd.icon}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm text-[#d0d0d0] font-medium leading-tight">{cmd.label}</span>
                <span className="block text-xs text-[#555] mt-0.5">{cmd.description}</span>
              </span>
              {i === safeSelected && (
                <span className="flex-shrink-0 text-[10px] text-[#444] bg-[#252525] px-1.5 py-0.5 rounded">↵</span>
              )}
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  )
}

export { COMMANDS }
