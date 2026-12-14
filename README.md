# 🤖 HRI 3D Robot Face Experiment — Static Study Replication Archive (`exp-face-replication`)

> **Archival Time Capsule:** This repository is a frozen public snapshot of the online experiment application used to collect the **static robot face** perception data for the companion paper ([`PEERbots/paper-face-replication`](https://github.com/PEERbots/paper-face-replication)). It is preserved as-is for reproducibility and transparency.
>
> **Looking to run your own online robot face study?** Use the actively maintained starter template instead: **[`PEERbots/vizij-online-study-starter`](https://github.com/PEERbots/vizij-online-study-starter)**.

A modular, web-based empirical research platform built with **React 19**, **TypeScript**, **Vite**, **Cloud Firestore**, and **Vizij 3D Engine** (`@vizij/runtime-react`). Designed for Human-Robot Interaction (HRI) researchers to quickly configure, deploy, and evaluate 3D robot face designs across within-subjects or between-subjects experimental protocols.

---

## 🌟 Key Features & Architecture

### 🎭 3D Vizij Rendering & Namespaced Context Isolation
- **Multi-Instance Viewport Pool**: Preloads 17 namespaced 3D face viewports (`vizij-baseline`, `vizij-blue_eyes`, etc.) in a pre-rendered pool, toggling visibility cleanly (`opacity-100` vs `opacity-0`) without unmounting/remounting WebGL contexts.
- **Isolated 3D Runtime Contexts**: Each viewport uses `<VizijRuntimeProvider key={instanceNamespace}>` for isolated state management.
- **Pure GLB Baseline Resetting**: Baseline face configurations are determined strictly by loading the 3D model GLB file fresh per namespace (no manual reset maps or legacy baseline inputs).
- **Flexible Robot Head Bezels**: Renders 3D WebGL faces inside customizable companion robot head displays (`paper_robot`, `circular`, `rectangular`, `fullscreen`), with base-resolved asset URLs (`import.meta.env.BASE_URL`).

### 🔀 Counterbalancing & Experimental Design
- **Williams' Latin Square Counterbalancing**: Generates **34 counterbalanced sequence orders** ($2N = 34$ for $N = 17$ conditions) to eliminate ordinal and first-order carryover effects.
- **Deterministic Participant Hash**: Hashes `PROLIFIC_PID` to assign participants to one of the 34 Latin Square rows uniformly.
- **Sequence Logging & Caching**: Sequence assignments are logged in Firestore (`latin_square_sequence_index`) and cached in `sessionStorage` (`vizij_seq_${sessionId}`).

### 🧭 Live URL Routing & History Management
- **Address Bar Synchronization**: Every step updates the URL search parameters in real time (`?step=consent`, `?step=demographics`, `?step=instructions`, `?step=trial&trial=1`..`17`, `?step=comments`, `?step=complete`).
- **Prolific Parameter Preservation**: Keeps `PROLIFIC_PID`, `STUDY_ID`, and `SESSION_ID` query parameters intact across all transitions.
- **Browser Back / Forward Support (`popstate`)**: Supports native browser Back and Forward navigation smoothly.
- **URL Tamper / Jump Protection**: If a participant edits the URL to skip ahead to a future trial, submitting that trial automatically routes them to the next unfilled trial.

### 💾 Progress Persistence (Zustand with LocalStorage)
- **Session Response Caching**: Participant credentials (`prolificPid`, `sessionId`), assigned Latin Square condition sequence, current step, trial index, demographics, and completed trial submissions are automatically persisted in `localStorage` under `vizij_experiment_session`.
- **Lossless Refresh & Review**: Refreshing the browser restores all previously entered answers and the participant's exact place in the trial order instantly.

### 📝 Defining Questions & Automated Data Storage
- **Config-Driven Architecture**: Add, modify, or remove questions in [`src/config/surveyConfig.ts`](src/config/surveyConfig.ts). All UI scales, LocalStorage serialization, and Cloud Firestore logging (`trial_logs`) propagate automatically without manual database mapping.
- **Detailed Guide**: See [Defining Experiment Questions & Automated Data Storage](docs/EXPERIMENT_QUESTIONS_AND_STORAGE.md) for step-by-step examples.

### 💬 Final Study Feedback Step
- **Open-Ended Comment Box**: Includes a final study feedback screen (`?step=comments`) prior to completion, featuring a 1000-character live counter, "Submit Comments & Finish", and "Skip & Complete Study" actions.
- **Timing Metrics**: Tracks `comments_duration_ms`, `instructions_duration_ms`, `consent_duration_ms`, and individual trial response times (`response_time_ms`).

### 🔥 Backend & Cloud Firestore
- **Cloud Firestore Integration**: Automated logging across `sessions`, `demographics`, and `trial_logs` collections.
- **Firestore Security Rules**: Includes strict production rules (`firestore.rules`) with write validation.

---

## 🚀 Quickstart

### Prerequisites
- Node.js `v18+` or `v20+`
- `npm` or `pnpm`

### Installation & Development Server

```bash
# 1. Clone the repository
git clone https://github.com/PEERbots/exp-face-replication.git
cd exp-face-replication

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
```

Visit `http://localhost:5173` to view the participant experience.

---

## ⚙️ How to Customize Your Experiment

You can configure a brand-new 3D robot face perception study in **3 simple steps**:

```
 ┌────────────────────────────────────────────────────────┐
 │ Step 1: Configure 3D Conditions & Surveys              │
 │ ➔ src/config/conditionConfig.ts                       │
 │ ➔ src/config/surveyConfig.ts                          │
 └───────────────────────────┬────────────────────────────┘
                             │
 ┌───────────────────────────▼────────────────────────────┐
 │ Step 2: Add 3D Models & Assets                         │
 │ ➔ public/faces/*.glb                                   │
 └───────────────────────────┬────────────────────────────┘
                             │
 ┌───────────────────────────▼────────────────────────────┐
 │ Step 3: Update Study Protocol Text                     │
 │ ➔ experiment_docs/*.md                                 │
 └────────────────────────────────────────────────────────┘
```

### Step 1A: Configure 3D Stimuli & Conditions (`src/config/conditionConfig.ts`)

Centralized configuration for study metadata and stimulus conditions:

```typescript
// 1. Study Metadata
export const EXPERIMENT_META = {
  studyTitle: 'Human Perception of Expressive 3D Robot Faces',
  studyId: 'vizij_robot_face_study_v1',
  estimatedDurationMinutes: 45,
};

// 2. Define Experimental Stimuli & Rig Adjustments
export const ROBOT_FACES: RobotFaceStimulus[] = [
  {
    stimulusId: 'baseline',
    glbUrl: '/faces/face_baseline.glb',
    displayType: 'paper_robot',
    adjustments: {}
  },
  {
    stimulusId: 'blue_eyes',
    glbUrl: '/faces/face_baseline.glb',
    displayType: 'paper_robot',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/l_iris/color/b': 1.0,
      'rig/study-rig-eye-test/propsrig/r_iris/color/b': 1.0,
    }
  },
];
```

### Step 1B: Configure Surveys & Questionnaires (`src/config/surveyConfig.ts`)

Centralized configuration for Likert rating scales, post-trial prompts, and demographic choices:

```typescript
// 1. Likert Rating Scales (Q1–Q7)
export const LIKERT_QUESTIONS: LikertQuestion[] = [
  {
    key: 'human_likeness',
    title: 'Q1. Human Likeness',
    description: 'Please rate this robot face on the following scale.',
    leftAnchor: 'Machinelike',
    rightAnchor: 'Humanlike'
  },
  ...
];

// 2. Post-trial Question Toggles & Prompts (Q8–Q10)
export const POST_TRIAL_QUESTIONS = {
  enableExplanationText: true,
  explanationPrompt: 'Q8. Explanation: Briefly explain why you gave this robot face the ratings above.',
  enableRobotNaming: true,
  namingPrompt: 'Q9. Robot Name: Give this robot a short name.',
  enableJobSuitability: true,
  jobSuitabilityPrompt: 'Q10. Job or Role Suitability: Which jobs do you think this robot would be suitable for?',
};
```

### Step 2: Add 3D GLB Face Models (`public/faces/`)

Place your GLTF/GLB 3D face models exported from the Vizij Authoring Tool or Blender into `public/faces/`. Reference them in `conditionConfig.ts` via `glbUrl: '/faces/your_model.glb'`.

### Step 3: Update Study Protocol Markdown (`experiment_docs/`)

Decoupled Markdown files govern all text displayed to participants:

- [`consent_form.md`](experiment_docs/consent_form.md): Institutional Review Board (IRB) consent details & eligibility.
- [`intro.md`](experiment_docs/intro.md): Welcome screen overview and duration.
- [`instructions.md`](experiment_docs/instructions.md): Task guidelines and instructions.
- [`debrief.md`](experiment_docs/debrief.md): Study completion, debriefing, and Prolific completion notice.

---

## 🎛️ Admin & Preview Mode

To test stimuli, inspect camera bounds, and adjust rig parameters live without walking through the full experiment flow, append `?preview=true` to your localhost URL:

```
http://localhost:5173/?preview=true
```

### Admin Preview Features:
- **Preset Viewer**: Select any of the 17 stimuli from a dropdown menu.
- **Live Rig Tuner**: Interactive sliders for eye gaze, eyebrow height, mouth opacity, and facial colors.
- **Rotation Helpers**: Quick 90° face rotation buttons.
- **JSON Delta Exporter**: Copy current slider adjustments directly as TypeScript code into `conditionConfig.ts`.

---

## 📊 Data Logging & Cloud Firestore Setup

This platform integrates directly with Cloud Firestore for secure, real-time data storage.

### 1. Set Environment Variables (`.env`)
Create a `.env` file in the root directory with your Firebase Web App credentials:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

### 2. Firestore Document Collections
Data is automatically logged across three Firestore collections:
- `sessions`: High-level session metadata, Prolific IDs, timing metrics, `latin_square_sequence_index`, and open-ended `study_comments`.
- `demographics`: Participant demographic survey responses.
- `trial_logs`: Individual trial evaluations (Q1–Q7 Likert ratings, Q8 explanation, Q9 robot name, Q10 job suitability, response times, and hover counts).

---

## 🧪 Testing & CI

Run automated unit tests and build validation:

```bash
# Run unit tests
npm run test

# Typecheck and production build
npm run build
```

---

## 📁 Repository Structure

```
exp-face-replication/
├── experiment_docs/             # Markdown study protocol files
│   ├── consent_form.md          # IRB Informed Consent
│   ├── demographic_questions.md # Demographics guidelines
│   ├── intro.md                 # Welcome overview
│   ├── per_face_questions.md    # Rating question reference
│   └── debrief.md               # Completion & debriefing
├── docs/                        # Technical & architecture documentation
│   ├── EXPERIMENT_QUESTIONS_AND_STORAGE.md # Question definitions & automated storage guide
│   └── planning/                # Technical plans, data schemas, & pipelines
├── public/                      # Static assets & 3D models
│   ├── faces/                   # 3D GLB face model binaries
│   └── images/                  # Companion robot body bezels
├── src/
│   ├── components/
│   │   ├── AdminPreview.tsx     # Admin tuner & preset previewer
│   │   ├── ExperimentController.tsx # Participant study flow, routing, & state
│   │   ├── LikertScaleGroup.tsx # 7-point rating scale component
│   │   └── VizijSceneViewer.tsx # 3D WebGL renderer container & namespace manager
│   ├── config/
│   │   ├── conditionConfig.ts   # 3D face stimuli & condition settings
│   │   ├── surveyConfig.ts      # Rating scales, post-trial prompts, & demographics
│   │   ├── index.ts             # Central config re-exporter
│   │   ├── experimentConfig.ts  # Central re-export alias
│   │   └── animations.ts        # Animation assets (blink, gaze sweep)
│   ├── hooks/
│   │   ├── useProlificParams.ts # URL query param reader (Prolific PID, Study ID, Session ID)
│   │   └── useVizijInputSync.ts # Vizij runtime input sync hook
│   ├── store/
│   │   └── useExperimentStore.ts # Central Zustand session & trial persistence store
│   └── utils/
│       ├── experimentalDesign.ts# Williams' Latin Square ordering & hashing
│       └── firestoreClient.ts   # Cloud Firestore database client
├── firestore.rules              # Firestore security rules
├── README.md                    # Platform documentation
└── package.json
```

---

## 📜 License

Distributed under the MIT License. Built for HRI researchers and designers working with expressive 3D robot faces.