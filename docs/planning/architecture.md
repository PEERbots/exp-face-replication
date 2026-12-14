# Technical Architecture Plan

This document outlines the recommended technical architecture for the `exp-face-replication` participant-facing experiment.

---

## 1. Tech Stack Overview

For an online behavioral and design guidelines experiment, we require a fast-loading, highly responsive, and reliable stack. The standard recommendation is:

| Layer | Recommended Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | **React (Vite) + TypeScript** | High performance, type safety for complex trial logic, rapid development, and rich ecosystem for interactive components. |
| **Styling & UI** | **Tailwind CSS + Base Web (BaseUI)** | Tailwind CSS for rapid utility-first layouts. Base Web (BaseUI) for robust, accessible, themeable UI components (form controls, modals, sliders). |
| **Database** | **Cloud Firestore** | Flexible NoSQL document database with instant real-time sync, zero server infrastructure management, seamless integration with Firebase Hosting, and granular security rules. |
| **Hosting** | **Firebase Hosting / Vercel** | Global CDN distribution ensuring <1s page load times worldwide, minimizing participant drop-off. |

---

## 2. Data Storage & Survey Analysis Strategy

Experimental and survey data collected in **Cloud Firestore** is stored across structured collections. To make data preparation straightforward for tools like **R, Python (Pandas), SPSS, or JASP**, we maintain clear document schemas.

### Primary Database: Cloud Firestore
Cloud Firestore stores participant data across four primary collections:
1. **`sessions/{session_id}`**: High-level participant metadata (Prolific IDs, browser environment, completion status).
2. **`demographics/{session_id}`**: Pre-experiment questionnaire answers (birth year, gender, race/ethnicity, robot familiarity).
3. **`trial_logs/{trial_id}`**: Per-trial behavioral logs (stimulus ID, condition, 7 Likert ratings Q1–Q7, text explanations Q8–Q10, reaction times).
4. **`design_feedback_survey/{session_id}`**: Optional post-experiment design feedback.

### Data Flattening & CSV Export for R / Python
To convert NoSQL document collections into rectangular (flat) tables for statistical analysis:
* **Export Script (`scripts/export_data.py` or Node script)**: Connects via Firebase Admin SDK or Firestore REST API to read collections and automatically output rectangular CSV files (`sessions.csv`, `demographics.csv`, `trial_logs.csv`).
* **Python Example (Pandas)**:
   ```python
   import firebase_admin
   from firebase_admin import credentials, firestore
   import pandas as pd

   cred = credentials.Certificate("serviceAccountKey.json")
   firebase_admin.initialize_app(cred)
   db = firestore.client()

   # Fetch all completed trial logs
   trials_ref = db.collection('trial_logs')
   docs = trials_ref.stream()
   trial_list = [doc.to_dict() for doc in docs]
   df = pd.DataFrame(trial_list)
   df.to_csv("trial_logs_flat.csv", index=False)
   ```

---

## 3. Frontend Rendering & Performance Guidelines

To ensure experimental validity, we must guarantee that all participants experience the visual elements consistently.

1. **Avoid Layout Shifts (CLS)**: Visual layout shifts during trials can affect participant reaction times and focus. All container elements must have predefined dimensions or aspect ratios.
2. **Pre-loading Assets**: All visual resources (diagrams, guideline images, interactive SVGs) must be pre-fetched during the Instruction/Consent screens so that trials load instantly.
3. **No Placeholders**: Never show empty spaces or loading spinners during a time-sensitive trial. Use offscreen rendering if necessary.
4. **Interaction Recording**: Use high-precision browser timestamps (`performance.now()`) instead of standard `Date.now()` to measure reaction times in milliseconds.

---

## 4. Styling & UI Design System (Tailwind + Base Web)

The application combines the utility-first flexibility of **Tailwind CSS** with the high accessibility standards of Uber's **Base Web (BaseUI)**.

### A. Layout vs. Component Styling
*   **Tailwind CSS**: Used to control layouts, grid structures, flexboxes, responsive sizing, margins, padding, and custom colors.
*   **Base Web (BaseUI)**: Used for functional components where keyboard accessibility, focus trapping, and clean inputs are critical (e.g., demographics drop-downs, survey sliders, consent popups).

### B. Integration Configuration (Co-existence)
Base Web uses **Styletron** for CSS-in-JS compilation. The two frameworks run in parallel without conflicts. The root configuration must render Styletron's provider nested with Tailwind directives:

```typescript
// src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { Client as Styletron } from 'styletron-engine-monolithic';
import { Provider as StyletronProvider } from 'styletron-react';
import { LightTheme, BaseProvider } from 'baseui';
import App from './App';
import './index.css'; // Contains @tailwind directives

const engine = new Styletron();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StyletronProvider value={engine}>
      <BaseProvider theme={LightTheme}>
        <App />
      </BaseProvider>
    </StyletronProvider>
  </React.StrictMode>
);
```

```css
/* src/index.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

---

## 5. Key Architectural Diagrams

Below is the interaction flow between the participant, the frontend app, the database, and the Prolific system:

```mermaid
sequenceDiagram
    autonumber
    actor Participant
    participant Prolific as Prolific Platform
    participant App as React Web App (Tailwind + BaseUI)
    participant DB as Cloud Firestore DB

    Participant->>Prolific: Clicks "Start Study"
    Prolific->>App: Redirects with URL params (?PROLIFIC_PID=abc&STUDY_ID=xyz...)
    App->>App: Parse URL parameters & check browser/resolution support
    App->>DB: Initialize Session (Set doc in 'sessions')
    App->>Participant: Show Consent -> Instructions -> Practice Trials
    loop Main Trials
        App->>Participant: Show visual task
        Participant->>App: Interacts (Keyboard/Mouse)
        App->>DB: Log Trial Data (Add doc to 'trial_logs')
    end
    App->>Participant: Post-task Survey (BaseUI form controls)
    App->>DB: Update Session with Survey Data (Set status = 'completed')
    App->>Participant: Show Completion Redirect button
    Participant->>Prolific: Redirect to completion URL (marks study as finished)
```
