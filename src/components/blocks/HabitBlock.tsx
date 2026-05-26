import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, addMonths, startOfMonth, endOfMonth, eachDayOfInterval, getDay } from 'date-fns'
import { useStore } from '../../store'
import type { HabitData } from '../../types'
import clsx from 'clsx'

// Set to a "YYYY-MM-DD" string to simulate a different day during development.
// Leave as null (or remove) before shipping.
const DEV_DATE: string | null = '2026-05-28'

function getToday(): string {
  return DEV_DATE ?? format(new Date(), 'yyyy-MM-dd')
}

// SVG circular progress indicator
function ProgressRing({ pct, size = 28, stroke = 3 }: { pct: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - pct * circ

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#2a2a2a" strokeWidth={stroke} />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={pct >= 1 ? '#22c55e' : '#3b82f6'}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />
    </svg>
  )
}

function CheckIcon({ checked }: { checked: boolean }) {
  return (
    <motion.div
      className={clsx(
        'w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border transition-colors duration-150',
        checked
          ? 'bg-[#3b82f6] border-[#3b82f6]'
          : 'border-[#3a3a3a] bg-transparent'
      )}
      whileTap={{ scale: 0.85 }}
    >
      <AnimatePresence>
        {checked && (
          <motion.svg
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.12 }}
            width="10" height="10" viewBox="0 0 10 10" fill="none"
          >
            <polyline points="1.5,5 4,7.5 8.5,2.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </motion.svg>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// Daily view card
function DailyCard({
  data,
  noteId,
  blockId,
  dateStr,
  compact = false,
}: {
  data: HabitData
  noteId: string
  blockId: string
  dateStr: string
  compact?: boolean
}) {
  const { toggleHabit } = useStore()
  const completed = data.completions[dateStr] ?? []
  const pct = data.habits.length > 0 ? completed.length / data.habits.length : 0
  const pctDisplay = Math.round(pct * 100)

  if (compact) {
    return (
      <div className="bg-[#1a1a1a] rounded-lg p-2 h-full">
        <div className="flex items-center gap-1 mb-2">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span className="text-[10px] font-semibold text-[#bbb]">Habits</span>
        </div>
        <div className="space-y-1">
          {data.habits.slice(0, 4).map(h => {
            const done = completed.includes(h.id)
            return (
              <button
                key={h.id}
                onClick={() => toggleHabit(noteId, blockId, h.id, dateStr)}
                className="flex items-center gap-1 w-full text-left group"
              >
                <div className={clsx(
                  'w-2.5 h-2.5 rounded-[2px] border flex-shrink-0',
                  done ? 'bg-[#3b82f6] border-[#3b82f6]' : 'border-[#3a3a3a]'
                )} />
                <span className={clsx(
                  'text-[9px] truncate',
                  done ? 'text-[#555] line-through' : 'text-[#888]'
                )}>
                  {h.name}
                </span>
              </button>
            )
          })}
          {data.habits.length > 4 && (
            <span className="text-[9px] text-[#444]">+{data.habits.length - 4} more</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-2">
          <span className="text-[10px] text-[#555] font-medium">{pctDisplay}%</span>
          <ProgressRing pct={pct} size={18} stroke={2.5} />
        </div>
      </div>
    )
  }

  return (
    <div className="bg-[#161616] rounded-xl border border-[#1e1e1e] p-4 min-w-[260px] max-w-[340px]">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-5 h-5 rounded-full bg-[#3b82f6]/20 flex items-center justify-center">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <span className="text-sm font-semibold text-[#ccc]">Habits</span>
        <span className="ml-auto text-xs text-[#444]">{format(new Date(dateStr + 'T00:00:00'), 'MMM d')}</span>
      </div>

      <div className="space-y-2">
        {data.habits.map(h => {
          const done = completed.includes(h.id)
          return (
            <motion.button
              key={h.id}
              onClick={() => toggleHabit(noteId, blockId, h.id, dateStr)}
              className="flex items-center gap-3 w-full text-left group py-0.5"
              whileHover={{ x: 2 }}
              transition={{ duration: 0.1 }}
            >
              <CheckIcon checked={done} />
              <span className={clsx(
                'text-sm transition-colors duration-150',
                done ? 'text-[#444] line-through' : 'text-[#ccc]'
              )}>
                {h.name}
              </span>
            </motion.button>
          )
        })}
        {data.habits.length === 0 && (
          <p className="text-sm text-[#444] italic">No habits yet</p>
        )}
      </div>

      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[#1e1e1e]">
        <span className="text-sm text-[#555] font-medium">{pctDisplay}%</span>
        <ProgressRing pct={pct} />
        <span className="ml-auto text-xs text-[#444]">
          {completed.length}/{data.habits.length} done
        </span>
      </div>
    </div>
  )
}

// Monthly calendar view
function MonthlyView({ data, noteId, blockId }: { data: HabitData; noteId: string; blockId: string }) {
  const { setHabitMonthOffset } = useStore()
  const baseDate = addMonths(new Date(), data.monthOffset)
  const monthStart = startOfMonth(baseDate)
  const monthEnd = endOfMonth(baseDate)
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Pad start to Sunday
  const startPad = getDay(monthStart)
  const padDays = Array(startPad).fill(null)

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <div className="w-full">
      {/* Month header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-[#ccc]">{format(baseDate, 'MMMM yyyy')}</h3>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setHabitMonthOffset(noteId, blockId, data.monthOffset - 1)}
            className="p-1.5 rounded-md text-[#555] hover:text-[#888] hover:bg-[#1e1e1e] transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button
            onClick={() => setHabitMonthOffset(noteId, blockId, 0)}
            className="px-2 py-0.5 rounded text-xs text-[#555] hover:text-[#888] hover:bg-[#1e1e1e] transition-colors"
          >
            Today
          </button>
          <button
            onClick={() => setHabitMonthOffset(noteId, blockId, data.monthOffset + 1)}
            className="p-1.5 rounded-md text-[#555] hover:text-[#888] hover:bg-[#1e1e1e] transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {dayNames.map(d => (
          <div key={d} className="text-center text-[10px] text-[#444] font-medium py-1">{d}</div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {padDays.map((_, i) => (
          <div key={`pad-${i}`} />
        ))}
        {days.map(day => {
          const dateStr = format(day, 'yyyy-MM-dd')
          const today = getToday()
          const isToday = dateStr === today
          const isFuture = dateStr > today

          return (
            <div
              key={dateStr}
              className={clsx(
                'rounded-lg overflow-hidden relative',
                isToday && 'ring-1 ring-[#3b82f6]/40'
              )}
            >
              <div className={clsx(
                'absolute top-1.5 right-1.5 text-[10px] font-medium z-10',
                isToday ? 'text-[#3b82f6]' : 'text-[#444]'
              )}>
                {format(day, 'd')}
              </div>
              <div className={clsx('h-full', isFuture && 'opacity-40')}>
                <DailyCard
                  data={data}
                  noteId={noteId}
                  blockId={blockId}
                  dateStr={dateStr}
                  compact
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Main HabitBlock
interface Props {
  noteId: string
  blockId: string
  data: HabitData
}

export default function HabitBlock({ noteId, blockId, data }: Props) {
  const { setHabitView, addHabit, removeHabit } = useStore()
  const [newHabitName, setNewHabitName] = useState('')
  const [addingHabit, setAddingHabit] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const today = getToday()

  const handleAddHabit = () => {
    const name = newHabitName.trim()
    if (!name) return
    addHabit(noteId, blockId, name)
    setNewHabitName('')
    setAddingHabit(false)
  }

  return (
    <div className="my-2 rounded-xl border border-[#1e1e1e] bg-[#111] overflow-hidden select-none">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-4 py-3 border-b border-[#1a1a1a]">
        <div className="flex items-center gap-0.5 bg-[#1a1a1a] rounded-lg p-0.5">
          <button
            onClick={() => setHabitView(noteId, blockId, 'daily')}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150',
              data.view === 'daily'
                ? 'bg-[#252525] text-[#e0e0e0] shadow-sm'
                : 'text-[#555] hover:text-[#888]'
            )}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            Today's Habits
          </button>
          <button
            onClick={() => setHabitView(noteId, blockId, 'monthly')}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150',
              data.view === 'monthly'
                ? 'bg-[#252525] text-[#e0e0e0] shadow-sm'
                : 'text-[#555] hover:text-[#888]'
            )}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
              <line x1="3" y1="15" x2="21" y2="15" />
              <line x1="8" y1="15" x2="8" y2="22" />
              <line x1="13" y1="15" x2="13" y2="22" />
            </svg>
            Monthly View
          </button>
        </div>

        <div className="flex-1" />

        <button
          onClick={() => {
            setAddingHabit(true)
            setTimeout(() => inputRef.current?.focus(), 50)
          }}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-[#555] hover:text-[#888] hover:bg-[#1e1e1e] transition-colors"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add habit
        </button>
      </div>

      {/* Add habit input */}
      <AnimatePresence>
        {addingHabit && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#1a1a1a] bg-[#0f0f0f]">
              <input
                ref={inputRef}
                value={newHabitName}
                onChange={e => setNewHabitName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleAddHabit()
                  if (e.key === 'Escape') { setAddingHabit(false); setNewHabitName('') }
                }}
                placeholder="Habit name..."
                className="flex-1 bg-transparent text-sm text-[#ccc] outline-none placeholder-[#333]"
              />
              <button
                onClick={handleAddHabit}
                disabled={!newHabitName.trim()}
                className="px-3 py-1 rounded-md text-xs font-medium bg-[#3b82f6] text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#2563eb] transition-colors"
              >
                Add
              </button>
              <button
                onClick={() => { setAddingHabit(false); setNewHabitName('') }}
                className="px-2 py-1 rounded-md text-xs text-[#555] hover:text-[#888] transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manage habits list in daily view */}
      {data.view === 'daily' && data.habits.length > 0 && (
        <div className="px-4 py-1 border-b border-[#1a1a1a] flex gap-2 flex-wrap">
          {data.habits.map(h => (
            <span
              key={h.id}
              className="group flex items-center gap-1 text-[10px] text-[#444] bg-[#1a1a1a] rounded px-2 py-0.5"
            >
              {h.name}
              <button
                onClick={() => removeHabit(noteId, blockId, h.id)}
                className="opacity-0 group-hover:opacity-100 text-[#333] hover:text-[#666] transition-opacity"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        <AnimatePresence mode="wait">
          {data.view === 'daily' ? (
            <motion.div
              key="daily"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.15 }}
            >
              <DailyCard data={data} noteId={noteId} blockId={blockId} dateStr={today} />
            </motion.div>
          ) : (
            <motion.div
              key="monthly"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15 }}
            >
              <MonthlyView data={data} noteId={noteId} blockId={blockId} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
