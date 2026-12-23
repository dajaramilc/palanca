English · [Español](README.es.md)

# Palanca

An installable calisthenics, gym and nutrition web app, in Spanish, designed for iPhone.

[![Tests](https://github.com/dajaramilc/palanca/actions/workflows/pruebas.yml/badge.svg)](https://github.com/dajaramilc/palanca/actions/workflows/pruebas.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Installable PWA](https://img.shields.io/badge/PWA-installable-5a4fcf.svg)
![No framework, no build step](https://img.shields.io/badge/framework-none-555.svg)

<img src="docs/img/portada.webp" alt="Palanca cover showing several app screens on phones" width="100%">

<p align="center"><img src="docs/img/demo.webp" alt="Animated walkthrough of Palanca: today's plan, the guided workout and progress" width="300"></p>

[Open the app](https://app.palanca.workers.dev) · [Demo](https://dajaramilc.github.io/palanca/), without accounts or AI. The interface is in Spanish only.

## What it does

### Plan

- Two modes, calisthenics or gym, and four workout types: strength, circuit, cardio and mobility. Pick one for a single day or as the plan for the whole week.
- Weekly rotation based on your training days, goal, equipment per place (home, park, gym), aches, priority muscles and up to 3 target skills.
- Tells you why each workout is scheduled.
- Weekly review that raises, lowers or deloads volume, and says why.
- 18 programs and 6 challenges of 21 days.

### Exercises

- 356 exercises across 13 progression ladders, called "palancas" (pull-up, front lever, planche, handstand, muscle-up, human flag and others), plus a catalog.
- A 3D mannequin shows the key positions of every exercise.
- Optional reminders for workouts, streak and meals, with three levels of insistence.
- You can create your own exercises and routines.

### Guided workout

- One exercise per screen: sets, weight, added load or assistance, optional RPE.
- Warm-up, ramp-up sets before the first heavy lift, supersets and a rest timer with sound.
- Stopwatch, EMOM, AMRAP and Tabata.
- Keeps the screen on where the browser allows it, and works offline.

### Levels

9 ranks named after materials (Arena, Tiza, Madera, Cobre, Hierro, Acero, Titanio, Diamante, Palanca; sand, chalk, wood, copper, iron, steel, titanium, diamond, lever) per exercise, muscle, group and overall, each with its own emblem. The scale is our own and approximate.

### Body and scan

- Weight with trend, measurements, body fat by tape (US Navy formula), FFMI, photos with side by side comparison and a recovery map.
- Guided camera scan: silhouette and 33 body points are computed on the phone with MediaPipe.
- Optionally, Gemini estimates muscle mass, definition, symmetry and V taper. The face is covered before anything is sent. The "measure on the phone only" mode sends nothing.

### Nutrition

- Take a photo of your plate: Gemini says what is on it and how much there seems to be, and a RAG step looks up each food in a table of 1,473. Calories and macros come from the table, never from the AI.
- Also by text, search, barcode, label or macros only. Everything can be corrected with one tap, and the app learns from your corrections.
- Energy, protein, carbohydrate and fat targets with the math shown, percentages per meal and an error margin on every figure.
- Weekly adjustment from your real weight, menu planner, shopping list, recipes, water, fasting and a weekly report.

A photo is not a scale: the app shows a range. Formulas are in [docs/nutricion.md](docs/nutricion.md) and table sources in [docs/alimentos.md](docs/alimentos.md) (both in Spanish).

### Progress

- Calendar, streaks that survive rest days, records, volume per muscle, achievements, year in review and share cards.
- Imports workouts from Hevy and Strong (CSV), and meals and weight from MyFitnessPal (ZIP or CSV). Exports CSV and a full backup.

### Coach

A chat that searches 75 training notes and cites the ones it uses. It knows the workout types, can propose a workout and, when you ask, acts as an agent inside the app: it changes your mode, weekly plan, today's workout type, days, time, place, equipment, aches, goals, programs or single exercises, even mid-workout. The app validates every change, shows what it did and lets you undo it. It cannot delete your history, meals or measurements.

### Account

- Optional Google sign-in, open to anyone. Workouts, measurements and meals are backed up automatically and come back on a new phone. Photos stay on the phone.
- Each person gets separate storage. The last 5 versions can be restored, and the account can be deleted from the app.
- On the public app, AI works only for its owner or with an access code. To use your own Gemini, Claude or NVIDIA key, follow [Turn on AI with your own key](docs/install.md#turn-on-ai-with-your-own-key).
- [Privacy policy](https://app.palanca.workers.dev/privacidad) and [terms of use](https://app.palanca.workers.dev/terminos), in Spanish.

### Design

Light, dark and Dark plus (pure black with purple details) themes: follow the phone or pick one in settings. Glassmorphism with a 3D scene made in CSS, no libraries, and 3D transitions. It honors the "reduce motion" setting.

## Screenshots

<table>
<tr>
<td align="center" width="33%"><img src="docs/img/hoy.webp" alt="Today screen with the day's workout and why it is scheduled" width="100%"><br>Today</td>
<td align="center" width="33%"><img src="docs/img/entreno.webp" alt="Guided workout with one exercise, its sets and the rest timer" width="100%"><br>Workout</td>
<td align="center" width="33%"><img src="docs/img/niveles.webp" alt="Ranks per exercise and per muscle" width="100%"><br>Levels</td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/img/cuerpo.webp" alt="Body tracking: weight, measurements and recovery" width="100%"><br>Body</td>
<td align="center" width="33%"><img src="docs/img/escaneo.webp" alt="Body scan with the camera guide and body points" width="100%"><br>Scan</td>
<td align="center" width="33%"><img src="docs/img/progreso.webp" alt="Progress with calendar, streaks and records" width="100%"><br>Progress</td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/img/nutricion.webp" alt="Nutrition for the day with calories, macros and percentages" width="100%"><br>Nutrition</td>
<td align="center" width="33%"><img src="docs/img/biblioteca.webp" alt="Exercise library with the progression ladders" width="100%"><br>Library</td>
<td align="center" width="33%"><img src="docs/img/coach.webp" alt="Coach chat with an answer that cites notes" width="100%"><br>Coach</td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/img/hoy-oscuro.webp" alt="Today screen in the dark theme" width="100%"><br>Dark theme</td>
<td align="center" width="33%"><img src="docs/img/entrada.webp" alt="First screen, with Google sign-in and the option to continue without an account" width="100%"><br>Sign in</td>
<td align="center" width="33%"><img src="docs/img/cuenta.webp" alt="Account sheet with backup, sign out and delete account" width="100%"><br>Account</td>
</tr>
</table>

## Run it locally

You need Node.js 22.19 or newer and Git.

```bash
git clone https://github.com/dajaramilc/palanca.git
cd palanca
npm install
cp .dev.vars.example .dev.vars   # edit both values
npm run dev                      # http://localhost:8787
```

`GEMINI_API_KEY` is free at [AI Studio](https://aistudio.google.com/apikey). `CODIGO` is an access code you make up so nobody else spends your AI quota: use lowercase letters, numbers and hyphens. You can use `NVIDIA_API_KEY` instead, or both. Without a key everything works except the coach, AI workout adjustment, AI scan analysis and logging food by photo or text.

The [installation guide](docs/install.md) covers Linux, macOS, Windows, your phone and common problems.

## Deploy to your own Cloudflare account

It runs on the Workers free plan. With a [Cloudflare](https://dash.cloudflare.com/sign-up) account:

```bash
npx wrangler login
npm run deploy
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put CODIGO
```

`deploy` prints your app's address when it finishes.

## Install on iPhone

1. Open your app's address in Safari.
2. Tap the page menu button, then Share (or the Share button, depending on your tab bar).
3. Choose "Add to Home Screen", leave "Open as Web App" on and tap Add.

## How it works

```mermaid
flowchart LR
  subgraph Phone["Phone"]
    App["Web app and service worker"]
    Data[("localStorage and IndexedDB")]
    Pose["MediaPipe: points and silhouette"]
    App --- Data
    App --- Pose
  end
  subgraph Cloudflare["Cloudflare Worker"]
    Assets["Files in public/"]
    API["/api/estado, /api/coach, /api/ajustar, /api/escaneo, /api/comida"]
    Index[("Indexes: notes and foods")]
    API --- Index
  end
  Gemini["Gemini API, Claude or NVIDIA"]
  Accounts[("Durable Objects: one backup per person")]
  Google["Google sign-in"]
  Assets --> App
  App -->|"account or code"| API
  API --- Accounts
  App --> Google
  API --> Gemini
```

The path of a coach question:

```mermaid
sequenceDiagram
  participant P as Phone
  participant W as Worker
  participant G as Gemini
  P->>W: Question, training context and code
  W->>W: Check the code
  W->>G: Request the question's vector
  G-->>W: Vector
  W->>W: Search by words (BM25) and by vectors, then merge both lists
  W->>G: Question, context and the 5 chosen notes
  G-->>W: Answer with citations
  W-->>P: Answer and cited sources
```

If the vector request fails, the search continues with words only.

## Layout

```text
public/   the app: datos/, logica/, nucleo/, vistas/, estilo/, vision/
src/      the Worker: /api routes and hybrid search
rag/      coach notes in Markdown (Spanish)
scripts/  utilities
test/     node --test suite
docs/     guides and images
```

## Privacy

Your workouts, measurements and photos stay on the phone (localStorage and IndexedDB). The Worker does not store them unless you sign in with Google (backup in your Cloudflare account) or turn notifications on: see the table. Clearing browser data erases them, so make backups from the app.

| Action | What leaves the phone |
|---|---|
| Using the app without AI | None of your training data. Only the app files are downloaded. |
| Asking the coach | The latest chat messages, a summary of your profile and training (level, equipment, aches, recent workouts) and your code. |
| Adjusting a workout with AI | Your request, today's workout, available exercises, that summary and your code. |
| AI scan | The photos with the face covered and your code, plus what the analysis needs. |
| "Measure on the phone only" scan | Nothing. |
| Logging food with a photo, text or label | The photos you choose, what you type and your code. |
| Reading a barcode | The barcode number, to Open Food Facts. |
| Signing in with Google (optional) | You go to Google, which returns your email and an identifier to your Worker. The backup (profile, workouts, weights, measurements, meals, notes and chat; no photos or code) stays in your Cloudflare account until you delete it. Anyone can sign in with Google and each person gets separate storage; as the administrator you could read that data. |
| Turning on notifications | To your Worker: the phone's subscription, chosen days and times, time zone, date of your last activity and meal, streak length and pause dates. Stored in your Cloudflare account. The notification text travels encrypted through Apple's, Google's, Mozilla's or Microsoft's push service. |

Whatever is sent goes through your Worker to Google. If you set `ANTHROPIC_API_KEY` (optional), it goes to Anthropic first. If you set `NVIDIA_API_KEY` (optional), the coach, workout adjustments, food logging and the body scan fall back to NVIDIA when Gemini does not respond. On the [Gemini free tier](https://aistudio.google.com/docs/terms), Google may use it to improve its products and human reviewers may read it; Google asks you not to send sensitive or personal information. The same terms require users to be 18 or older and treat the European Economic Area, Switzerland and the UK differently: read them before publishing your copy.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local server at http://localhost:8787 |
| `npm test` | Tests |
| `npm run indexar` | Rebuilds the RAG index. Needs the key; without it the index is saved without vectors. |
| `npm run indexar:alimentos` | Rebuilds the food table vectors (takes two days with the free key, which allows 1,000 texts per day; run it again and it resumes). |
| `npm run cache` | Updates the offline file list and version. Run it after changing anything in `public/`. |
| `npm run deploy` | Publishes to your Cloudflare account |

## Tests

`npm test` runs the suite in `test/` with `node --test`. GitHub Actions runs it on every push and pull request to `main`.

## Roadmap

- English interface.
- More coach notes.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Report vulnerabilities privately: [SECURITY.md](SECURITY.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Credits and licenses

The code is [MIT](LICENSE) licensed. The Archivo typeface, MediaPipe, its pose model and the food data have their own licenses: [THIRD_PARTY.md](THIRD_PARTY.md).

## Disclaimer

Palanca is not medical or nutritional advice. If something hurts or you have a health condition, see a professional. Ranks and body estimates are approximate. This project is not affiliated with any other app or brand.
