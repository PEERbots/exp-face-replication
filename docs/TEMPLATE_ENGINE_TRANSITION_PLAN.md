# Transition Plan: Refactoring ViziJ Experiment into a Modular Template Engine

## Overview & Goal
This document defines the architectural gap between the current codebase (built for a specific 17-face robot perception experiment) and a fully generalizable **Experiment Template Engine**. 

The goal of this transition is to allow future researchers to fork this repository, modify a single JSON/TypeScript configuration file (`studyConfig.ts` or `experiment.config.json`), drop in their 3D GLB assets, and immediately launch a new perception/HRI study without editing React component logic or Firestore logging pipelines.

---

## Current Architecture Assessment: Hardcoded vs Generalizable

```mermaid
graph TD
    A["studyConfig.ts (Schema Config)"] --> B["Experiment Engine"]
    B --> C["Dynamic Step Pipeline"]
    B --> D["Dynamic Viewport Renderer (WebGL 3D)"]
    B --> E["Generic Form Generator"]
    B --> F["Universal Firestore Logger"]

    subgraph Current Hardcoded Areas
        G["Hardcoded Steps (welcome, consent, demo, trials, comments)"]
        H["Hardcoded Q8, Q9, Q10 Form Components in TSX"]
        I["Hardcoded Demographics Form Layout"]
        J["Hardcoded Firestore Payload Keys"]
    end
```

### 🟢 What is Already Generalizable & Reusable
1. **Williams' Latin Square Counterbalancing**: `experimentalDesign.ts` dynamically handles any $N$ stimuli using counterbalanced sequence rows ($2N$).
2. **3D Asset Viewport Pool**: `VizijSceneViewer.tsx` and `ViziJRobotFace.tsx` dynamically load 3D GLB models from any URL path and namespace WebGL contexts.
3. **URL Routing & Browser History Sync**: Deep-linking, `popstate` Back/Forward handling, and Prolific parameter retention work independently of trial count or step names.
4. **Session Response Persistence**: `sessionStorage` caching mechanism seamlessly saves/restores progress for any step or trial index.
5. **Automatic Viewport Screenshot Capture**: Offscreen 2D canvas composite capture works cleanly for any GLB mesh / face model.

### 🔴 What is Currently Hardcoded & Needs Refactoring
1. **Hardcoded Step Pipeline**: Step flow (`'welcome' | 'consent' | 'demographics' | 'instructions' | 'trials' | 'comments' | 'complete'`) is hardcoded in `ExperimentController.tsx`.
2. **Hardcoded Qualitative Questions (Q8, Q9, Q10)**:
   - `Q8. Explanation` (textarea)
   - `Q9. Robot Name` (input)
   - `Q10. Job Suitability` (checkbox group)
   These inputs are explicitly coded into the TSX layout rather than driven by a configuration schema.
3. **Hardcoded Demographics Form**: Demographic questions (birth year, gender, race, education, robot experience) are directly built into JSX instead of generated from a question array.
4. **Hardcoded Data Logging Payloads**: `logDatabase` writes explicit keys (`human_likeness`, `explanation`, `robot_name`, `job_suitability`).
5. **Hardcoded Study Branding**: Text descriptions, titles, and trial instructions are baked into component JSX.

---

## Target Template Engine Architecture

### 1. Schema-Driven Study Configuration (`src/config/studyConfig.ts`)
A single, declarative configuration object defining the entire study:

```typescript
export interface StudyConfig {
  studyId: string;
  title: string;
  description: string;
  prolificRedirectUrl?: string;

  steps: ExperimentStepConfig[];

  stimuli: StimulusConfig[];

  trialSurvey: FormFieldConfig[];

  demographics: FormFieldConfig[];

  inspection: {
    minInspectionTimeSeconds: number;
    autoCaptureScreenshotSeconds: number;
  };
}
```

### 2. Generic Form Field Generator Component (`<GenericFormGenerator />`)
A reusable form renderer supporting all field types:
- `likert_group`: Multi-question 7-point Likert scale grid with optional question randomization.
- `text`: Short text input (e.g. Robot Name).
- `textarea`: Long text input (e.g. Explanation).
- `checkbox_group`: Multi-select checkboxes with option shuffling and pinned "None of the above".
- `radio_group`: Single-select radio buttons.
- `select`: Dropdown select menus.

### 3. Dynamic Firestore Logger (`src/utils/firestoreLogger.ts`)
Converts any dynamic form output into structured key-value maps:
```typescript
await logTrialResponse({
  sessionId,
  trialNumber,
  conditionId,
  responses: formValues, // Dynamic key-value map
  screenshotUrl,
  timing: { responseTimeMs, hoverCount, inspectionDurationMs }
});
```

---

## Proposed Transition Plan (Phased Roadmap)

### Phase 1: Form Schema & Dynamic Form Generator
- [ ] Create `FormFieldConfig` TypeScript interface.
- [ ] Build `<GenericFormGenerator />` component replacing hardcoded Q1-Q10 fields in `ExperimentController.tsx`.
- [ ] Migrate `LIKERT_QUESTIONS`, `Q8`, `Q9`, and `Q10` into `studyConfig.ts`.

### Phase 2: Schema-Driven Step Pipeline
- [ ] Replace hardcoded step `switch` statement in `ExperimentController.tsx` with a dynamic step manager.
- [ ] Allow researchers to enable/disable optional steps (e.g., enable/disable `comments` step, `demographics` step, or `instructions` step).

### Phase 3: Configurable Demographics & Study Text
- [ ] Convert demographic options in `surveyConfig.ts` to `FormFieldConfig[]`.
- [ ] Move welcome text, consent terms, and completion messages into `studyConfig.ts`.

### Phase 4: CLI & Template Documentation
- [ ] Create an `npm run create-study` script or CLI wizard.
- [ ] Write a step-by-step `TEMPLATE_GUIDE.md` for researchers looking to fork and adapt the repository.

---

## Verification Plan

### Automated Verification
- Run existing unit test suite (`npm test`) to ensure Latin Square generator, WebGL viewer, and Firestore helpers remain compatible.
- Validate `npm run build` with zero TypeScript errors.

### Manual Verification
- Test running the experiment with a dummy configuration (e.g. 5 custom stimuli and 3 custom survey questions) to verify complete dynamic rendering and logging.
