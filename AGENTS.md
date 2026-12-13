# AI Bootcamp — UI Design System Specification for AI Agents (Antigravity)

This document is the authoritative design system reference for **Antigravity** and any automated coding agents working on the AI Bootcamp codebase. Every new component, modal, page, or revision MUST strictly adhere to these specifications.

---

## 1. Core Visual Identity & Tone

- **Theme**: Luxury editorial engineering aesthetic. Dark warm obsidian ground, ivory/cream text, and luminous orange glow accents.
- **Background Ground**: `#0C0B0A` (`--black`) with elevated panel layers (`#141210`, `#181614`).
- **Primary Accent**: Pure Tailwind Orange `#F97316` (`--orange`, `--gold`). Used for active states, neon glows, eyebrow tags, and interactive focus indicators.
- **Primary Text**: Ivory / Cream `#FAF6F0` (`--text`, `--cream`).
- **Secondary / Muted Text**: Dimmed warm ivory `#D8CBB4` (`--text-muted`). **Never use cool neutral gray (`#6B7280`)** — always maintain the warm ivory temperature.
- **Typography**:
  - Page & Section Headings: `font-serif` (`Cormorant Garamond`), normal or medium weight, leading-snug.
  - Project & Simulation Card Titles: `font-heading text-lg font-semibold tracking-tight leading-snug text-gold-metal` across both Guided Projects and Company Simulation cards. **Never use `font-serif` on project card titles.**
  - Subtitles, UI controls, copy: `font-sans` (`Inter` / `Montserrat`).
  - Eyebrows, pills, status: `text-[10px]` or `text-[11px] font-semibold uppercase tracking-widest`.

---

## 2. Icon & Graphic Guidelines (STRICT RULE)

> [!IMPORTANT]
> **NO SILLY EMOJIS IN THE UI**
> Never use emojis (such as 🍎, 🪟, ⚙️, 🗺️, 🚀, 🤖, 🧠, 📦) inside UI buttons, badge pills, selects, or modal dialogs.

- **Standard Icons**: Use clean flat Lucide icons (e.g. `FolderGit2`, `Compass`, `Terminal`, `Cpu`, `Layers`, `Plus`, `X`, `ChevronDown`, `CheckCircle2`, `Sparkles`).
- **Brand Emblems**: Use clean monochrome SVG silhouettes (`MicrosoftIcon`, `AppleIcon` in `src/components/ui/CompanyIcons.tsx`, backed by `public/apple-logo-svgrepo-com.svg` and `public/microsoft-150-svgrepo-com.svg`) that inherit `currentColor`.
- **Dark/Light Mode Adaptation**:
  - All company brand icons must dynamically adapt across themes via `fill="currentColor"` and paired Tailwind styles (e.g., `text-sky-700 dark:text-sky-200` for Apple, `text-blue-700 dark:text-blue-200` for Microsoft).
  - Standalone SVG files in `public/` embed media queries (`@media (prefers-color-scheme: dark)`) for dark/light resilience.
- **Section & Banner Cards**:
  - Full-width hero or track overview cards must be steady and calm. **Never apply `.card-premium` or 3D cursor tilt to wide horizontal section cards** — use stationary rim borders (`border border-cream/15 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)]`) with top ambient hairline glints.

---

## 3. The Rim Border & Glint Architecture

All primary cards and interactive panels feature a defined rim border and corner glow:

```css
/* Card surface tokens */
.editorial-card,
.card-premium {
  --glow-edge: 0.45;
  --glow-rim: 0.26;
  --glow-lit: 0;
  --cursor-lit: 0;
}
```

- **Classes to Use**:
  - `.card-premium glow-tl` (top-left lit), `.glow-tr` (top-right lit), `.glow-br` (bottom-right lit), `.glow-l` (left lit).
  - `.editorial-card glow-tl` for secondary interactive cards.
- **Anatomy of a Rim Border**:
  - Double hairline border: subtle outer border (`border-cream/20` or `border-line`).
  - Corner bloom gradient spilling outward.
  - Traveling glint that sweeps across the rim on hover.

---

## 4. Modal & Dialog UI Pattern

Whenever building or modifying a modal dialog (such as the **Instructor Studio** content creation modal):

```tsx
/* Modal Backdrop */
<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">

  /* Rim-Border Container */
  <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-cream/20 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)] shadow-[0_32px_96px_-20px_rgba(0,0,0,0.95),0_0_40px_-8px_rgba(249,115,22,0.2)] animate-in slide-in-from-bottom-4 duration-300">
    
    /* Top hairline ambient glint */
    <div className="absolute top-0 inset-x-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.6)_50%,transparent_90%)] pointer-events-none" />

    /* Modal Header */
    <div className="flex items-center justify-between px-7 pt-6 pb-5 border-b border-white/[0.08]">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-orange/30 bg-orange/10 text-[10px] font-semibold uppercase tracking-widest text-orange shadow-[0_0_12px_-3px_rgba(249,115,22,0.3)]">
          Instructor Studio
        </span>
        <h2 className="font-serif text-2xl text-cream font-normal">Title</h2>
      </div>
      <button className="rounded-full border border-cream/15 bg-white/[0.03] text-text-muted hover:text-cream hover:bg-white/[0.08] p-2 transition-all">
        <X className="w-4 h-4" />
      </button>
    </div>

    /* Form Body */
    ...
  </div>
</div>
```

- **Input Fields & Selects**:
  - Class: `rounded-xl border border-white/[0.12] bg-[#141210] px-4 py-2.5 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none focus:ring-1 focus:ring-orange/30 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]`
  - Always pair with uppercase tracking-widest label: `text-[11px] font-semibold uppercase tracking-widest text-text-muted`.

---

## 5. Buttons & Controls System

### A. Primary Action Button (The Ivory Sheen Pill)
The primary call-to-action is an **ivory / cream pill** with dark text and an orange ambient rim shadow:
```tsx
<button className="rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-7 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_8px_24px_-8px_rgba(249,115,22,0.45)] hover:shadow-[0_12px_28px_-6px_rgba(249,115,22,0.65)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer">
  Action Label
</button>
```
> [!CAUTION]
> **NEVER apply `text-white` to the primary button.** The background is solid cream (`#FFFFFF` to `#F0E6D4`), so white text renders completely invisible. The text must always be `text-[#0C0B0A]`.

### B. Secondary / Outline Button
```tsx
<button className="rounded-full border border-cream/20 bg-white/[0.02] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10 transition-all cursor-pointer">
  Cancel / Secondary
</button>
```

### C. Tab & Filter Switchers (Pill Selectors)
```tsx
// Active State
className="px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider bg-orange text-white shadow-md shadow-orange/20"

// Inactive State
className="px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider border border-white/[0.1] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream transition-all"
```

---

## 6. Pills & Badges Architecture

- **`DifficultyPill`** ([`src/components/learning/primitives.tsx`](file:///Users/abundant-swapnil/Documents/Coding/AI-Bootcamp/src/components/learning/primitives.tsx#L29-L39)):
  - `BEGINNER`: `border-emerald-500/30 bg-emerald-500/10 text-emerald-300`
  - `INTERMEDIATE`: `border-cream/30 bg-cream/10 text-text`
  - `ADVANCED`: `border-cream/45 bg-cream/15 text-text`
  - `PRODUCTION`: `border-purple-500/35 bg-purple-500/10 text-purple-300`
- **`CompanyPill`** ([`src/components/learning/primitives.tsx`](file:///Users/abundant-swapnil/Documents/Coding/AI-Bootcamp/src/components/learning/primitives.tsx#L44-L68)):
  - Renders a clean flat vector icon (`MicrosoftIcon` or `AppleIcon`) followed by company name.
  - Microsoft: `border-blue-500/35 bg-blue-500/10 text-blue-200 shadow-[0_0_12px_-4px_rgba(59,130,246,0.35)]`
  - Apple: `border-sky-400/35 bg-sky-500/10 text-sky-200 shadow-[0_0_12px_-4px_rgba(56,189,248,0.35)]`
- **`MetaPill`**:
  - Class: `px-3 py-1 rounded-full border border-white/[0.07] bg-white/[0.03] text-[11px] text-text-muted`

---

## 7. Shared State Rules (Company Simulations & Curriculum)

- All company simulation reads, task completions, and notes MUST flow through the singleton shared store: [`src/lib/simulationStore.ts`](file:///Users/abundant-swapnil/Documents/Coding/AI-Bootcamp/src/lib/simulationStore.ts).
- Never keep independent or isolated local task state for simulation projects. Both the Paths view (`/paths`, `/paths/company-simulation`) and Projects view (`/projects`, `/projects/[slug]`) share identical records and real-time state.

