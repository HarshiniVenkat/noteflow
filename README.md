# Noteflow

A minimal, keyboard-first note editor inspired by Notion’s slash commands, with a custom **`/habit`** block that embeds an interactive habit tracker inside your notes.

**Stack:** Vite + React + TypeScript, Tailwind CSS, Zustand (with `localStorage` persistence), Framer Motion.

## Video walkthrough

[Loom — Task 3 demo](https://www.loom.com/share/a0ed14e6d5074ed1a93a3ecc9f22914b)

## Setup

```bash
npm install
npm run dev    # http://localhost:5173
```

Production build:

```bash
npm run build
npm run preview
```

No environment variables. No backend.

## Features

- Block-based editor (`/heading`, `/bullet`, `/numbered`, `/todo`, `/divider`, `/habit`, …)
- Slash menu at the start of a block
- Per-block habit tracker with daily and monthly views
- Notes and completions persist in the browser via Zustand + `localStorage`

## MVP notes

- Text blocks use `<textarea>` elements (not `contentEditable`) for predictable keyboard behavior.
- Not optimized for mobile or multi-tab sync.
- No inline bold/italic within a line (by design for this MVP).

## More detail

Product rationale, edge cases, and tradeoffs: [APPROACH.md](APPROACH.md)
