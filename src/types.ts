export type BlockType =
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'text'
  | 'bold'
  | 'todo'
  | 'bullet'
  | 'numbered'
  | 'quote'
  | 'divider'
  | 'habit'

export interface Habit {
  id: string
  name: string
}

export interface HabitData {
  habits: Habit[]
  completions: Record<string, string[]> // "YYYY-MM-DD" -> completed habit IDs
  view: 'daily' | 'monthly'
  monthOffset: number // 0 = current month, -1 = prev, etc.
}

export interface Block {
  id: string
  type: BlockType
  content: string
  checked?: boolean
  habitData?: HabitData
}

export interface Note {
  id: string
  title: string
  blocks: Block[]
  createdAt: number
  updatedAt: number
}

export interface SlashCommand {
  id: BlockType
  label: string
  description: string
  icon: string
  keywords: string[]
}
