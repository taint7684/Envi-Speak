# P1 handover — AI1 to AI2

**Status:** WIP; not ready to accept as complete.
**Validation:** `npm run lint` passes. `npm run build` compiles the app, then fails during TypeScript checking (errors below).

## What is implemented

- Next.js app shell with desktop sidebar, mobile bottom navigation, teal design tokens, Inter font, light/dark theme, and settings entry.
- Today, practice-mode, Reflex, progress, settings, onboarding, and per-sentence speaking routes/components.
- Dexie local database, profile persistence, review-event logging/replay helpers, and curriculum planning through day 180.
- A curriculum test file with boundary-day cases, plus replay, speech-metric, and sync-merge tests. These tests have **not** been run.
- MediaRecorder recording/playback and an RMS-based speech-onset prototype in `useSpeechMetrics`.
- Supabase client and append-only event sync implementation, including local outbox/cursor and event merge/replay helpers. This has **not** been verified against a live Supabase project or two devices.
- Service-worker registration and a PWA service worker.
- AI provider configuration is present; no production AI conversation flow is implemented or verified.

## Build and lint results

`npm run lint`: **PASS** (exit code 0).

`npm run build`: **FAIL** after successful compilation, during TypeScript checking. Exact output:

```text
src/lib/content.ts(47,14): error TS2322: Type '{ id: string; label: string; pack: string; topic: number; round: number; layer: string; cefr: string; en: string; slots: string[]; cue_en: string; vi_hint: string; review_status: string; }[]' is not assignable to type 'Sentence[]'.
  Type '{ id: string; label: string; pack: string; topic: number; round: number; layer: string; cefr: string; en: string; slots: string[]; cue_en: string; vi_hint: string; review_status: string; }' is not assignable to type 'Sentence'.
    Types of property 'label' are incompatible.
      Type 'string' is not assignable to type '"[MOCK]"'.
src/lib/curriculum.ts(127,51): error TS2339: Property 'round2Focus' does not exist on type '{ weekIndex: number; topicId: number; round: number; chunks: string[]; }'.
Failed to type check.
```

No separate `typecheck` npm script is defined; the build runs the TypeScript check.

## Data and unfinished work

- `data/batch1_from_pdf.json` through `data/batch10_from_pdf.json` contain **856 extracted records** in total. They are not wired into the runtime curriculum/content path.
- The runtime currently imports `data/mock_sentences_P1.json` (20 entries marked `[MOCK]` / draft), not the extracted 856 records. The requested approved/rephrased learning content is therefore not complete.
- The app has a Supabase client and sync code, but the schema has not been applied/verified against the owner’s Supabase project. Authentication, RLS behavior, conflict/reconnect behavior, and the desktop-to-phone 5+2=7 acceptance scenario remain unverified.
- Microphone permissions, device loss, audio playback, and onset metrics have not been tested with a real device/browser. The VAD is an RMS prototype, not a validated production VAD.
- PWA installation/offline behavior, the light/dark desktop/mobile screenshot matrix, and the full test suite remain unverified.
- No complete P1 acceptance report exists yet.
- AI configuration does not constitute a working AI feature; provider calls and fallback behavior have not been integrated/verified in the app.

## Files changed or added in the current worktree

**Modified tracked files**

- `.env.example`
- `next.config.ts`
- `package.json`
- `package-lock.json`
- `src/app/globals.css`
- `src/app/layout.tsx`
- `src/app/manifest.ts`
- `src/app/page.tsx`
- `src/app/practice/page.tsx`
- `src/app/progress/page.tsx`
- `src/app/settings/page.tsx`
- `src/components/app-shell.tsx`

**New files in the worktree**

- `data/batch1_from_pdf.json` through `data/batch10_from_pdf.json`
- `data/mock_sentences_P1.json`
- `docs/ai_system_prompts.md`
- `docs/content_pipeline.md`
- `docs/curriculum_P1.json`
- `docs/deployment_guide.md`
- `docs/references/1000 Cụm từ thông dụng.pdf`
- `docs/roadmap_P2_to_P8.md`
- `docs/tech_specs.md`
- `public/sw.js`
- `scripts/extract_pdf_to_json.mjs`
- `src/app/onboarding/page.tsx`
- `src/app/reflex/page.tsx`
- `src/app/speak/[sentenceId]/page.tsx`
- `src/components/progress-dashboard.tsx`
- `src/components/sentence-card.tsx`
- `src/components/speech-session.tsx`
- `src/components/sw-register.tsx`
- `src/components/sync-panel.tsx`
- `src/components/sync-runtime.tsx`
- `src/components/theme-toggle.tsx`
- `src/components/today-dashboard.tsx`
- `src/hooks/useSpeechMetrics.ts`
- `src/lib/content.ts`
- `src/lib/curriculum.ts`
- `src/lib/db.ts`
- `src/lib/profile.ts`
- `src/lib/recordings.ts`
- `src/lib/replay.ts`
- `src/lib/reviews.ts`
- `src/lib/speech-metrics.ts`
- `src/lib/supabase.ts`
- `src/lib/sync-merge.ts`
- `src/lib/sync.ts`
- `tests/curriculum.test.ts`
- `tests/replay.test.ts`
- `tests/speech-metrics.test.ts`
- `tests/sync-merge.test.ts`
- `docs/P1_HANDOVER.md` (this handover)

`tsconfig.tsbuildinfo` is modified locally by the build but is left unstaged as generated metadata.

## Commit and source-data handling

The original PDF and the `batch*_from_pdf.json` extracted records are left in the worktree for AI2, but are excluded from the public commit to avoid redistributing the source material/extracted source text. `.env.local` is not tracked and is ignored by `.gitignore`. `.env.example` contains empty key placeholders; `config/ai.json` contains model/quota configuration, not API keys.
