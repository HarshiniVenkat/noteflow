# APPROACH.md — Noteflow (Task 3)

## What I Built

**Noteflow** — a minimal, keyboard-first note editor inspired by Notion's slash-command interaction model, extended with a custom `/habit` block.

The core product thesis: Have a light-weight approach to Notion, keeping only the core functionalities.

The novel addition is the **Habit Tracker block** (`/habit`), which embeds a full interactive habit tracker directly inside a document — no separate app, no mode switch.

---

## Why This Problem

I picked Option 3 (Clone and Improve) because as a regular use of Notion, I love and admire thisapp and it's featurse on a constant basis. I wanted to choose a problem statement that excites me to build and I've always wondered how Notion built the slash command. So this was a fun exploration :)

The habit tracker idea came from a real friction point: I've tried manually setting up a habit tracker on Notion and it's a very annoyingly time consuming process. So why not have a slash command for that??!! I've used my product judgement to build a habit tracker which solves my day-to-day use case. Would love to get the team's feedback!

---

## Key Features

### Block-based editor with textarea elements (not contentEditable)

I chose individual `<textarea>` elements for each text block instead of a single `contentEditable` div. Trade-off: less powerful (no inline formatting within a block), but dramatically simpler to implement correctly. Arrow key navigation, focus management, and Enter/Backspace semantics are all explicit and predictable. For an MVP, this is the right call.

### Slash menu triggers only on block start

The slash menu opens when the entire block content starts with `/`. Notion triggers it mid-line too, but that requires tracking cursor position relative to word boundaries, which is complex in textarea-land. For MVP: clean start-of-block trigger, which covers the vast majority of real usage.

### Habit data is per-block, persisted in Zustand + localStorage

Each `/habit` block owns its own habits and completions. Two habit blocks in the same document are independent. This is intentional — you might want different habit sets in different notes (morning routine vs. work goals). Completions are stored as `{ "YYYY-MM-DD": [habitId, ...] }` which makes the monthly calendar view cheap to compute.

### Monthly view shows interactive checkboxes for past dates

The monthly calendar doesn't just show historical data — you can check off habits for any past day. This is useful for retroactive tracking ("I did this yesterday but forgot to log it"). Future dates are rendered at 40% opacity to signal they're not actionable.

### Default habits seeded on insertion

When you insert a `/habit` block, it pre-populates with three real-world habits (Interview Prep, 70g Protein, 10k steps). This is a deliberate product choice: an empty tracker is uninspiring. Pre-seeding gives users something to react to — they'll either keep them, delete them, or edit them. Either way, engagement is higher than a blank state.

### State in Zustand with localStorage persistence

No backend. All state lives in Zustand with the `persist` middleware writing to `localStorage`. Notes and habit completions survive page reload. For an MVP with no auth, this is exactly right.

#### Why not the alternatives?

| Option | Why it was ruled out |
|---|---|
| `useState` per component | Notes are read by both Sidebar and Editor simultaneously. Sharing that state requires lifting it to `App.tsx` and threading it down as props through every layer — prop drilling that grows with every new feature. No persistence either: refresh the page, everything is gone. |
| React Context + `useState` | Solves prop drilling, but introduces two new problems. First, persistence still has to be wired manually — a `useEffect` to write to `localStorage` on every change and another to read on load, with JSON parse error handling written by hand. Second, any change to the Context value re-renders every consumer, even those that only use a different part of the state. Typing one character triggers a re-render of every note in the sidebar. |
| Redux | The right call at team scale where enforced conventions pay off. Here it's ceremony with no payoff: one action like `toggleHabit` requires a type constant, an action creator, a reducer case, a selector, and Provider wiring — five moving parts for one button click. Zustand does the same thing in eight lines in one file. |
| SQLite (via WASM) | Powerful, but async queries add loading states to every read. The binary WASM module adds ~1MB to the bundle. Structured queries and relational joins are not needed here — the data is a small JSON tree, never more than a few KB in practice. The complexity cost is not justified. |
| Backend (REST + database) | The brief explicitly scoped this out: "no backend required unless necessary." Beyond that, a backend adds auth, deployment, infrastructure, and network latency to every read and write. For a single-user local tool, that is pure cost with zero benefit. |

**Why Zustand wins for this problem specifically:**

1. **No Provider.** Unlike Context or Redux, nothing wraps the app. `useStore()` works anywhere without setup.
2. **Selective re-renders.** Components only re-render when the slice of state they subscribe to actually changes — automatic, no memoization boilerplate.
3. **`persist` is one line.** `persist({ name: 'noteflow-storage' })` handles serialization, deserialization, and parse-failure recovery. Zero localStorage code written by hand.
4. **Actions live next to state.** All 12 actions are in the same file as the state shape. No separate reducers, no dispatch, no action creators.

The constraint that sealed it: once "no backend, local storage is enough" was accepted, the question became *what is the lightest thing that gives global state + automatic localStorage persistence?* Zustand with `persist` is exactly that answer — the entire store is ~250 lines versus 500+ lines across 4+ files in Redux.

---

## Edge Cases Considered

| # | Edge Case | Status | Brief |
|---|---|---|---|
| 1 | Slash menu stuck when clicking a different block | Fixed | `slashState` was never cleared on focus change. Added `onBlur` with a 150ms deferred close so clicking the menu itself doesn't prematurely dismiss it. |
| 2 | Slash menu stuck when clicking outside the editor | Fixed | Same `onBlur` fix — fires whether focus moves to another block or leaves the editor entirely. |
| 3 | Divider and habit blocks had no delete path | Fixed | Neither Backspace nor any UI affordance could remove them. Added hover-reveal `×` buttons to both — centered in the divider rule, top-right on the habit block. |
| 4 | Slash menu selection index out of range on filter narrow | Fixed | Raw `selected` state resets async; one render cycle fires with index past end of filtered list. Derived `safeSelected = Math.min(selected, filtered.length - 1)` synchronously and used it everywhere. |
| 5 | `inputRefs` accumulated stale entries for deleted blocks | Fixed | Ref callback stored `null` on unmount instead of deleting the key. Changed to `delete inputRefs.current[block.id]` on `null`. |
| 6 | Date display off by one day for users west of UTC | Fixed | `new Date('YYYY-MM-DD')` is parsed as UTC midnight by spec; `date-fns` renders in local time. Changed to `new Date(dateStr + 'T00:00:00')` to force local-time parsing. Completion keys are unaffected (pure string comparison). |
| 7 | Backspace on a block containing only `/` | Safe | Content is `/`, not empty — the empty-block delete guard doesn't fire. `onChange` runs next, content becomes `''`, slash menu closes. Block stays but is now empty, as expected. |
| 8 | Deleting the last remaining note | Safe | `deleteNote` detects `remaining.length === 0` and creates a fresh note before setting it active. The app is never in a zero-note state. |
| 9 | Numbered list counter across non-consecutive blocks | Safe | Counter walks backwards from current index and breaks on the first non-numbered block. Two separate numbered lists each start from 1 automatically. |
| 10 | Arrow key navigation past divider/habit blocks | Safe | ArrowUp/Down skip non-text blocks — if the adjacent block is a divider or habit, the cursor jumps to the next text block beyond it. |
| 11 | Adding a habit with empty or whitespace-only name | Safe | `handleAddHabit` runs `name.trim()` and returns early if empty. The Add button is also disabled when the input is blank. |
| 12 | Zero habits in a habit block | Safe | Progress denominator guards against divide-by-zero — `pct = habits.length > 0 ? ... : 0`. Daily card shows "No habits yet". |
| 13 | Removing a habit that had past completions | Accepted | The habit's ID is removed from the `habits` array but old completion entries in `completions` still reference it. Those orphaned IDs are harmless — they never match any rendered habit — and storage cost is negligible. |
| 14 | Two browser tabs open to the same app | Known limit | `localStorage` writes don't broadcast across tabs. Both tabs diverge from the moment either makes a change. No `BroadcastChannel` or `storage` event listener is wired up. |
| 15 | `localStorage` quota with long-term habit use | Known limit | Completions accumulate indefinitely — one date key per day per habit block. No eviction policy. Practically fine for months of use; would need pruning for multi-year retention. |

---

## What Breaks First Under Pressure

1. **Long notes with many blocks** — no virtualization. 50+ blocks will feel sluggish on older hardware due to Framer Motion's layout animations on every update.
2. **Monthly view with many habits** — the compact day cards truncate at 4 habits and show "+N more". With 10+ habits, the day cells become unreadable.
3. **Concurrent tabs** — two tabs open to the same app will diverge state since localStorage writes don't cross-tab synchronize (no BroadcastChannel or storage event listener).
4. **Mobile** — not designed for touch. The slash menu and keyboard navigation assume a physical keyboard.
5. **localStorage quota** — habit completions accumulate indefinitely. A user tracking 10 habits daily for a year adds ~365 date keys per habit block. No eviction policy.

---

## What I'd Build Next

1. **Inline formatting** — migrate to a proper ProseMirror/Tiptap editor for bold, italic, code spans within a line while keeping the slash-command UX. Also extend to include colors and emojis
2. **Block drag reordering** — drag handle already rendered (opacity:0 on hover); add `@dnd-kit/sortable`
3. **Habit streak tracking** — count consecutive days of 100% completion, show streak badge in the daily view header. Also have the option to view progress with charts
4. **Note search** — Cmd+K opens a fuzzy search across all notes

---

## Setup

```bash
cd task3
npm install
npm run dev          # http://localhost:5173
```

For a production build:
```bash
npm run build
npm run preview      # preview the built output
```

No environment variables required. No backend.

---

## Stack

| Layer | Choice | Why |
|---|---|---|
| Build | Vite + React + TypeScript | Fast HMR, excellent DX |
| Styling | Tailwind CSS v3 | Utility-first, zero dead CSS |
| Animation | Framer Motion | First-class layout animations, AnimatePresence |
| State | Zustand + persist middleware | Minimal boilerplate, localStorage out of the box |
| Date math | date-fns | Tree-shakeable, no moment.js weight |
| IDs | nanoid | Short, URL-safe random IDs |
