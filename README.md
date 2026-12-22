# ATLAS — A world of words. · v1.0.0

[Open ATLAS](https://fbzalimovk2-star.github.io/ATLAS/) All illustrations are AI-generated using ImageGen. All dialogue and word audio is synthesized. The application serves these files locally and sends no learner content to generation services.

A self-contained Next.js static language reader with 15 A1 chapters. English has French translations. All other editions have English translations. Japanese reading aids are optional.

## Run

Use a current Node.js installation. Development and verification used Node 26 on Windows. From the project directory, run `npm ci` for a clean install, `npm run build` for the static export, and `npm run preview` to serve it at http://127.0.0.1:4173/. The local preview serves only files from out. The app uses hash navigation. Use HTTP even for local reading.

For development use `npm run dev`. For tests, install Chromium with `npx playwright install chromium --only-shell`, build at the root path and run `npm test`. The test runner starts the static preview if it is not already running. Screenshots go in work.

## Pages project paths

Set `ATLAS_ORIGIN` to the approved HTTPS origin for the social card and Open Graph page URL. For example, the following PowerShell commands prepare a local simulation. Replace the example origin before an approved release.

```powershell
$env:ATLAS_ORIGIN = 'https://example.github.io'
$env:NEXT_PUBLIC_BASE_PATH = '/ATLAS'
npm run build
npm run preview
```

Open http://127.0.0.1:4173/ATLAS/ for this simulation. Use another PORT if a root preview is running. Verify the favicon, atlas-social.png and chapter deep links. Only the contents of `out` belong in a Pages artifact. Keep work, source and local tools outside the artifact. Clear both variables for regular root development. Pushes to main deploy through GitHub Actions.

For a repository served at /ATLAS/, set `$env:NEXT_PUBLIC_BASE_PATH='/ATLAS'` in PowerShell before building and previewing. Use the exact repository slug without a trailing slash. The export in out includes .nojekyll. Clear this setting for a root deployment or ordinary local tests. The production origin is https://fbzalimovk2-star.github.io with base path /ATLAS.

## Reader guide

Arrow keys select books. Enter opens the selected book. On touch, choose a cover and tap Open. Use Contents to jump chapters. Play the conversation, choose a line to replay it, and use the language toggle for translations. The waveform is a seek control. Select an underlined word for a definition. Both tap assembly and typing use the conversation as the model answer. Japanese accepts the model sentence or its complete reading from the lesson. Typed replies ignore case and common punctuation but retain accents. For a different correct phrasing, the exercise still requires the original script.

“Practise again” places the item in the due queue. “I knew it” moves the next check to tomorrow. The saved list and the due queue are independent. The localStorage key atlas.reader.v1 tracks current steps, completed chapters, word IDs and review dates. A reset removes all of this reader’s progress on this origin. In-progress unsubmitted input and playback position are temporary.

## Materials

- app/chapters.json contains the authored dialogues, translations, words, cues, exercise tiles and explanations. Each chapter contains four turns, two vocabulary items, one sentence and three checks. The chapter index is used to match media and progress. Keep these identifiers stable.
- app/cues.json and app/waves.json provide measured audio boundaries and waveform amplitudes. The 45 MP3 files are pre-rendered synthetic speech. No runtime service, key or account is needed. Update timing data whenever a recording changes.
- public/art contains 35 original ImageGen illustrations packaged as WebP. Title type, bookmarks, live labels and controls are rendered separately. The concept screenshots are not shipped.
- Fontsource packages provide the self-hosted font files. GSAP coordinates the spatial book opening. Motion handles shared tiles, book selection and reveal sequences. The reduced-motion preference removes travel.
- work is local scratch material and is not required to build. No databases or external analytics are used. Tests cover Chromium. The copy and audio have not had independent classroom or native-speaker review.



