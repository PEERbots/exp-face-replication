# Defining Experiment Questions & Automated Data Storage

This guide explains how all experiment questions are defined in this codebase and how their responses automatically propagate into **LocalStorage** (for participant session recovery) and **Cloud Firestore** (for statistical analysis and logging).

---

## 1. Architectural Philosophy: "Define Once, Auto-Propagate"

In this application, **all survey questions—including Likert scales, open-ended explanations, robot naming, and role choices—are completely config-driven**:

1. **You define the question in [`src/config/surveyConfig.ts`](../src/config/surveyConfig.ts)** specifying its type (`likert`, `textarea`, `text`, `radio`, `checkbox_group`), title, validation rules, and choices.
2. **[`DynamicSurveyRenderer.tsx`](../src/components/DynamicSurveyRenderer.tsx)** automatically renders the appropriate UI control (scales with anchors, textareas, inputs, or multi-select checkboxes).
3. **Form Validation** runs automatically via `validateSurvey(questions, values)`.
4. **LocalStorage** automatically serializes the responses via Zustand (`vizij_experiment_session`).
5. **Cloud Firestore** automatically logs all question responses as top-level fields in `trial_logs`.

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. Question Config: `src/config/surveyConfig.ts`                       │
│    (Define `TRIAL_QUESTIONS` with types: likert, text, textarea, etc.) │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (auto-propagates)
┌───────────────────────────────────▼────────────────────────────────────┐
│ 2. Dynamic UI: `DynamicSurveyRenderer.tsx`                             │
│    (Auto-renders inputs, scales, & validates required fields)          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (auto-propagates)
                     ┌──────────────┴──────────────┐
                     ▼                             ▼
┌──────────────────────────────────────┐ ┌──────────────────────────────┐
│ 3. LocalStorage Persistence          │ │ 4. Cloud Firestore Logs      │
│    `vizij_experiment_session`        │ │    `trial_logs` collection   │
│    (Survives page refresh & restart) │ │    (All fields logged direct)│
└──────────────────────────────────────┘ └──────────────────────────────┘
```

---

## 2. Type-Safe Question Schemas (`src/types/survey.ts`)

Question types and step schemas are defined in [`src/types/survey.ts`](../src/types/survey.ts). The configuration file [`src/config/surveyConfig.ts`](../src/config/surveyConfig.ts) only imports these types to specify the experiment steps and questions at each step:

```typescript
export interface BaseQuestionConfig {
  id: string;             // Database & state key (e.g. 'human_likeness', 'explanation')
  title: string;          // Heading (e.g. "Q1. Human Likeness")
  description?: string;   // Optional subtitle or instruction prompt
  required?: boolean;     // Defaults to true
}

// 1. Likert Rating Scale Group (Original beloved unified card design with circular buttons)
export interface LikertScaleItem {
  id: string;             // e.g. 'human_likeness'
  leftAnchor: string;     // e.g. "Machinelike"
  rightAnchor: string;    // e.g. "Humanlike"
  min?: number;           // Defaults to 1
  max?: number;           // Defaults to 5
}

export interface LikertGroupQuestionConfig extends BaseQuestionConfig {
  type: 'likert_group';
  items: LikertScaleItem[];
  randomizeItems?: boolean;
}

// 2. Standalone Likert Rating Scale
export interface LikertQuestionConfig extends BaseQuestionConfig {
  type: 'likert';
  min?: number;           // Defaults to 1
  max?: number;           // Defaults to 5
  step?: number;          // Defaults to 1
  leftAnchor: string;
  rightAnchor: string;
}

// 2. Single-line Text Input
export interface TextQuestionConfig extends BaseQuestionConfig {
  type: 'text';
  placeholder?: string;
  minLength?: number;
}

// 3. Multi-line Textarea
export interface TextareaQuestionConfig extends BaseQuestionConfig {
  type: 'textarea';
  placeholder?: string;
  minLength?: number;
  rows?: number;
}

// 4. Radio Selection (Single Choice)
export interface RadioQuestionConfig extends BaseQuestionConfig {
  type: 'radio';
  options: SelectOption[];
  allowSelfDescribe?: boolean;
  selfDescribeValue?: string;
}

// 5. Checkbox Group (Multi-select)
export interface CheckboxGroupQuestionConfig extends BaseQuestionConfig {
  type: 'checkbox_group';
  options: SelectOption[];
  noneOptionValue?: string; // Exclusive 'None of the above' option
}

export type SurveyQuestionConfig =
  | LikertQuestionConfig
  | TextQuestionConfig
  | TextareaQuestionConfig
  | RadioQuestionConfig
  | CheckboxGroupQuestionConfig;
```

---

## 3. How to Add or Modify Questions

All trial evaluation questions are defined in the `TRIAL_QUESTIONS` array in `src/config/surveyConfig.ts`.

### Example 1: Adding a New Likert Rating Scale
Add your item to `TRIAL_QUESTIONS`:

```typescript
// src/config/surveyConfig.ts
export const TRIAL_QUESTIONS: SurveyQuestionConfig[] = [
  // ... existing questions ...
  {
    id: 'warmth',
    type: 'likert',
    title: 'Q8. Perceived Warmth',
    description: 'Please rate how warm or cold this face feels to you:',
    leftAnchor: 'Cold / Aloof',
    rightAnchor: 'Warm / Welcoming',
    min: 1,
    max: 5,
    required: true
  }
];
```
**What happens automatically:**
1. A new 1–5 rating scale appears in the evaluation panel with "Cold / Aloof" and "Warm / Welcoming".
2. The trial cannot be submitted until a rating is selected.
3. `warmth` is saved in `localStorage`.
4. Firestore `trial_logs` receives `"warmth": 4` as a top-level field.

---

### Example 2: Adding an Open-Ended Text Question
```typescript
// src/config/surveyConfig.ts
export const TRIAL_QUESTIONS: SurveyQuestionConfig[] = [
  // ... existing questions ...
  {
    id: 'voice_suggestion',
    type: 'text',
    title: 'Q9. Voice Tone',
    description: 'What kind of voice should this robot have?',
    placeholder: 'e.g. Soft, energetic, robotic...',
    minLength: 3,
    required: true
  }
];
```
**What happens automatically:**
1. An input box with placeholder and description renders.
2. Form requires at least 3 characters before the user can proceed.
3. `"voice_suggestion": "soft and friendly"` is automatically saved in `localStorage` and logged in Firestore.

---

### Example 3: Adding or Editing Multi-Select Choices
```typescript
// src/config/surveyConfig.ts
export const JOB_SUITABILITY_OPTIONS: SelectOption[] = [
  { value: 'education', label: 'Education' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'customer_service', label: 'Customer Service & Retail' }, // New option
  { value: 'none', label: 'None of the above' }
];
```
**What happens automatically:**
1. Checkbox list updates in the UI.
2. If the user clicks "None of the above", any other selected jobs are automatically cleared.
3. Saved in Firestore under `job_suitability: ['education', 'customer_service']`.

---

## 4. How Responses Are Stored

### LocalStorage (`vizij_experiment_session`)
Managed via Zustand's `persist` middleware in [`src/store/useExperimentStore.ts`](../src/store/useExperimentStore.ts):

```json
{
  "state": {
    "prolificPid": "6543210abcdef",
    "studyId": "STUDY_9876",
    "sessionId": "PROLIFIC_SESSION_12345",
    "sessionType": "prolific",
    "blockSequence": ["robot_face_01", "robot_face_05", ...],
    "step": "trials",
    "currentBlockIndex": 2,
    "demographics": {
      "birthYear": "1994",
      "gender": "Woman",
      "race": "Asian / PI",
      "education": "Bachelor's degree",
      "robotRelationship": ["media_robots"]
    },
    "trialSubmissions": {
      "1": {
        "human_likeness": 4,
        "friendliness": 5,
        "warmth": 4,
        "explanation": "Looks kind and expressive",
        "robot_name": "Aria",
        "job_suitability": ["healthcare", "education"],
        "response_time_ms": 14200,
        "hover_count": 3
      }
    },
    "studyComments": ""
  }
}
```

---

### Cloud Firestore Collections

Logging is executed via `logDatabase(collectionName, data)` in [`src/utils/firestoreClient.ts`](../src/utils/firestoreClient.ts).

#### `trial_logs` Document (Created on each trial submit):
```json
{
  "session_id": "PROLIFIC_SESSION_12345",
  "trial_number": 1,
  "condition_name": "robot_face_01",
  "stimulus_id": "robot_face_01",
  "human_likeness": 4,
  "friendliness": 5,
  "warmth": 4,
  "explanation": "Looks kind and expressive",
  "robot_name": "Aria",
  "job_suitability": ["healthcare", "education"],
  "response_time_ms": 14200,
  "hover_count": 3,
  "created_at": "2026-09-03T12:00:00.000Z"
}
```
*Note: All answers are logged as **top-level document fields**, making direct analysis in Python/Pandas, R, JASP, or SPSS effortless without unpacking nested dictionaries.*

---

## 5. Developer Checklist

When adding or modifying questions:
1. [ ] Edit `TRIAL_QUESTIONS` in `src/config/surveyConfig.ts`.
2. [ ] Run `npm test` to verify validation and dynamic survey unit tests.
3. [ ] Run `npm run build && npm run lint` to verify TypeScript types and build output.
