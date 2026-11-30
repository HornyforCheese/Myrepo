# Mutiny Media Windows V200000 — Development Progress

## Scope

## Ask AI internet search

Added a saved web-search control inside Ask AI using the existing aiWebSearch setting and Jina/Keenable integration. All selected model providers receive actual returned search evidence. Removed the premature 4.5-second race that silently discarded slow search results. Search status distinguishes sources found, no results and unavailable search; Chat receives dated evidence/citation instructions and a no-web-evidence instruction when search fails. Existing clickable references remain in Chat. Chromium Ask AI interaction tests and 13 AI/web compatibility tests pass; live model calls remain deferred until the user supplies their keys during testing.

## Settings and updater follow-up

Provider, model, key-entry and model-refresh controls were removed from Ask AI; existing Settings > AI Search owns these controls. Ask AI retains settings navigation and a setup link when a key is missing. Actual Chromium interaction checks and player routing regressions pass after the move.

The signed-updater build configuration now embeds Mutiny's generated public verification key, enables updater artifacts, sets package/Tauri/Cargo version to 1.1.0-beta.1 after the 1.0.1 migration checks, and points to the dedicated windows-updates release feed. Publication requires a matching installer signature and a successful build. The feed, signed installer and ZIP are uploaded together after success; no successful publication for this revision is claimed yet. Existing 1.0.1 installations need one manual migration to this build because they lack the endpoint/key.

Actual Chromium video measurement using the W3C Sintel trailer: four seconds with animation disabled decoded 96 frames with zero dropped frames (3.980 seconds advanced); four seconds animated decoded 96 frames with zero drops (4.000 seconds advanced). This establishes uninterrupted browser playback for those short samples, not Windows/mpv performance or long-duration stability. Anime is already adjacent to Movies/Shows in current desktop navigation.

## Ask AI follow-up — 2026-11-30

Live OpenRouter/Groq/Gemini verification is explicitly deferred to user testing: user will add credentials then. Windows builds failed at the deleted nanojson release URL. The build now uses the same pinned e9d656d revision from TeamNewPipe's JitPack endpoint, SHA-256 `7e3743401a5f4e2330f4d5f95f0f7a7772f518158e67e9cce432b1e2f2e33643`; archive inspection confirmed `com.grack.nanojson` classes and Java 8 build provenance. Both staging and the dependency resolver use that endpoint/digest. This is a newly pinned upstream artifact, not a byte-identical copy of the deleted repackaged JAR.

Executed `tests/ask-ai-browser-check.mjs` against the actual MutinyDesktopActions component mounted in Chromium. PASS: failed-question retry repeats the exact failed question, cancellation re-enables input, close/reopen succeeds, switching to Titles Only clears stale retry state, and Chat-only control labels disappear. Service/settings/navigation dependencies are test fixtures; these checks do not certify live AI calls or full-app persistence. Source inspection confirms SettingsProvider persists the settings object through its standard profile store and backup includes settings storage keys; profile/restart/restore UI execution is still pending.

Executed `tests/avatar-browser-check.mjs` in real Chromium: PASS for enable/disable, reduced-motion changes, scroll-out pause, scroll-in recovery and explicit visibility recovery. The test mounts the actual PirateAvatar React component; it does not certify the full application or Windows playback performance. An image-editing candidate sprite sheet was generated and visually reviewed, then rejected because pixels and character details changed outside the permitted face regions. It is not bundled. Live provider tests remain blocked by missing test credentials; no token or credential values were searched or printed.

Titles Only now starts independent requests, hides conversation role labels and web-reference links, and uses Search titles/Clear results/Retry search controls. Changing modes clears failed-request state, partial text and drafts. Clearing results also clears failed requests. Reduced-motion preferences now disable timer-driven blinking and react to preference changes at runtime.

Outstanding acceptance remains explicit: precise artist-reviewed avatar frames have not replaced the CSS facial overlays; normal/enlarged Windows rendering and playback performance have not been visually measured; live OpenRouter/Groq/Gemini calls require configured test credentials; profile and backup/restore behavior needs UI verification. Existing automated tests establish transport and resolver behavior, not those manual acceptance items.

## Current installer preparation

Retry now retains the actual failed question. Chat displays decoded answer text during SSE delivery. Avatar activity uses IntersectionObserver to stop outside the visible scroll area. Animation preference now belongs to the main Settings type/defaults/loader and is shared by Ask AI and AI settings. The earlier manual Cloudflare, compatibility-frame and title-bar-safe Source Deck changes are included in this checkpoint. The Cloudflare integration script syntax has been repaired and its guarded patches applied successfully to the complete checkout. Verification completion requires a clearance cookie rather than merely loading a page.

43 compatibility tests pass. Six changed settings/AI modules pass formatting and lint. The settings/visibility/retry typecheck passed; combined Source Deck typecheck is pending. Local Rust check is unavailable because cargo is absent from PATH; Windows Actions supplies Rust. No Windows installer for this combined revision is yet certified. Animated avatar appearance and playback-performance testing remain manual acceptance items. CSS facial overlays remain an explicit visual-quality limitation rather than approved pixel-art animation frames.

Prompt 1 of 5: Interface and Avatar Upgrades. Windows application only. Android is explicitly out of scope.

## Baseline (2026-11-23 Pacific Time)

- Existing Ask AI implementation inspected in `src/lib/mutiny/desktop-actions.tsx` and the recovered complete Windows source.
- Existing AI provider/model/key integration is functional and must be preserved.
- Existing title resolution uses `resolveAiSuggestions` and `AiResultList`; resolved results already navigate to title details.
- Existing requests use `AbortController`, providing the foundation for stop-generation and recovery.
- No authoritative human pixel-art pirate avatar is present in the workbench or recovered Windows source.
- Workspace filesystem is full (approximately 16 MB free), preventing creation of a clean detached baseline checkout.
- Baseline test attempt without dependencies failed because TypeScript is not installed in the workbench.
- Retrying with the recovered checkout's TypeScript reached the suite, but the runner cannot spawn the managed Node binary (`EPERM`); direct compatibility tests reported 4 passing and 6 environment/dependency failures.
- A previous, separate Cloudflare/source-deck task has uncommitted files. They are preserved and must not be included in the V200000 checkpoint.

## Checkpoint Status

### Checkpoint 1 — Ask AI interface

- [x] Existing implementation inspected.
- [x] Existing provider integrations, result resolver and cancellation support identified.
- [ ] Titles Only landing mode.
- [ ] Full Chat mode.
- [ ] Authoritative avatar displayed in Chat.
- [ ] Copy, retry and stop controls.
- [ ] Focus, keyboard and accessibility verification.

The authoritative master has now been received in pirate.zip and extracted unchanged to `public/ai-avatar/pixel_pirate_with_charcoal_glove.png`. SHA-256: `1ee1b98a66b3596f7fca482c17ffef6516569073d6461c21c017097009d843be`. Chat displays this exact asset with pixelated scaling. Titles Only/Chat selectors, copy-response and stop-generation controls have been added. Windows reconstruction stages the updated component and master asset. Animation, retry, full validation and the recoverable completion checkpoint remain pending.

### Checkpoint 2 — Avatar visual preservation

- [ ] Master asset received and checksummed.
- [ ] Original preserved byte-for-byte as default idle frame.
- [ ] Pixel-art scaling verified.

### Checkpoint 3 — Avatar animations

- [ ] Idle/blink state.
- [ ] Thinking state.
- [ ] Talking state.
- [ ] Recovery and visibility lifecycle.

### Checkpoint 4 — Performance and settings

- [ ] Animation toggle.
- [ ] Reduced resource usage and playback isolation.
- [ ] Typecheck, relevant tests and Windows build validation.

## Modified Files

## Prompt 1 implementation verification

- Added `pirate-avatar.tsx` and `pirate-avatar.css`: immutable idle master, low-frequency blinking, subtle thinking motion with the original hand-on-chin pose, and three talking mouth positions. Facial motion uses small composited overlays; visual acceptance on Windows remains pending.
- Talking is driven by actual SSE text deltas, with a 350 ms inactivity timeout. Thinking resumes between chunks. Stop, close, completion and failure clear the active state. Hidden documents pause all avatar activity; reduced-motion preferences disable CSS movement.
- Animation preference is available in Ask AI and AI provider settings and persists locally. Pixelated scaling is used. No playback APIs are called by animation code.
- Streaming transport handles split UTF-8/SSE chunks, provider errors and abort signals; existing non-streaming callers remain compatible.
- Final checks: 43 compatibility tests PASS; player regression suite PASS; complete-source TypeScript check PASS with a 6 GB Node heap; changed-file formatting/lint PASS (four modules). Existing Vite plugin deprecation warnings remain unrelated to this task.
- Windows workflow stages the avatar master, component, styles, AI transport and settings modules. Windows build and interactive visual acceptance remain pending; this document does not certify those checks.
- Additional modified files: `.github/workflows/reconstruct-windows-1.0.1.yml`, `src/lib/mutiny/ai-services.ts`, `src/lib/mutiny/ai-provider-settings.tsx`, `src/lib/mutiny/desktop-actions.tsx`, `tests/ai-services-compat.test.mjs`.

Latest verification: AI provider compatibility passes; `git diff --check` passes. The player regression runner reaches child-process integration checks but fails to spawn the managed Node executable with EPERM. Retry response now reruns the last user turn without duplicating subsequent assistant output. Titles Only accepts an empty conversational answer while resolving the returned titles. Full animation implementation and Windows validation remain incomplete; this is a partial recoverable checkpoint, not Prompt 1 acceptance.

- `DEVELOPMENT_PROGRESS.md` — tracking document required by Prompt 1.
- `ACCEPTANCE_CRITERIA.md` — verifiable Prompt 1 completion criteria.

## Known Issues and External Blockers

1. The authoritative avatar image is absent. Implementation cannot legally or accurately recreate its face, logos, clothing or pixel art.
2. The workspace volume is full, preventing dependency installation and a clean baseline checkout.
3. This managed Linux environment cannot directly validate the Windows NSIS executable; GitHub Actions is the intended Windows build validator after implementation.

