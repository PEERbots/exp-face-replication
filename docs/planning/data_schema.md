# Database Schema & Data Analysis Plan

This document details the database schema and data modeling strategy for **Cloud Firestore**. It focuses on document collection structures, security rules, data integrity, and workflows for statistical analysis in **R, Pandas/Python, JASP, or SPSS**.

---

## 1. Document Collection Strategy

To keep experiment logs organized and easy to analyze, data is organized into four Firestore document collections: `sessions`, `demographics`, `trial_logs`, and `design_feedback_survey`.

```
                  ┌──────────────────────┐
                  │       sessions       │ (doc ID: session_id)
                  └──────────┬───────────┘
                             │
            ┌────────────────┼────────────────┐
            │ (1-to-1)       │ (1-to-many)    │ (1-to-1)
 ┌──────────▼───────────┐ ┌──▼────────────┐ ┌──▼────────────────────┐
 │     demographics     │ │   trial_logs   │ │design_feedback_survey│
 └──────────────────────┘ └────────────────┘ └──────────────────────┘
 (doc ID: session_id)      (auto-gen ID)     (doc ID: session_id)
```

---

## 2. Collection & Document Definitions

### A. `sessions` Collection
- **Collection Name**: `sessions`
- **Document ID**: `session_id` (from Prolific URL parameter)
- **Document Schema**:
```json
{
  "session_id": "string",
  "prolific_pid": "string",
  "study_id": "string",
  "started_at": "timestamp / ISO string",
  "completed_at": "timestamp / ISO string | null",
  "consent_duration_ms": "number (milliseconds spent on consent page)",
  "instructions_duration_ms": "number (milliseconds spent reading instructions)",
  "browser_name": "string",
  "browser_version": "string",
  "os": "string",
  "screen_width": "number",
  "screen_height": "number",
  "consent_given": "boolean",
  "attention_checks_failed": "number",
  "status": "string ('started' | 'completed' | 'failed_attention' | 'timed_out')",
  "session_type": "string ('prolific' | 'pilot' | 'local')"
}
```

### B. `demographics` Collection
- **Collection Name**: `demographics`
- **Document ID**: `session_id`
- **Document Schema**:
```json
{
  "session_id": "string",
  "duration_ms": "number (milliseconds spent completing demographics)",
  "birth_year": "number",
  "gender": "string",
  "gender_self_describe": "string",
  "race_ethnicity": "string",
  "race_self_describe": "string",
  "education_level": "string",
  "robot_relationship": ["string"],
  "created_at": "timestamp / ISO string"
}
```

### C. `trial_logs` Collection
- **Collection Name**: `trial_logs`
- **Document ID**: Auto-generated document ID
- **Document Schema**:
```json
{
  "session_id": "string",
  "trial_number": "number",
  "condition_name": "string",
  "stimulus_id": "string",
  "human_likeness": "number (1-5)",
  "friendliness": "number (1-5)",
  "intelligence": "number (1-5)",
  "trustworthiness": "number (1-5)",
  "age_impression": "number (1-5)",
  "gender_impression": "number (1-5)",
  "overall_likeability": "number (1-5)",
  "explanation": "string",
  "robot_name": "string",
  "job_suitability": ["string"],
  "response_time_ms": "number",
  "hover_count": "number",
  "created_at": "timestamp / ISO string"
}
```

### D. `design_feedback_survey` Collection
- **Collection Name**: `design_feedback_survey`
- **Document ID**: `session_id`
- **Document Schema**:
```json
{
  "session_id": "string",
  "visual_complexity": "number (1-5)",
  "aesthetic_satisfaction": "number (1-5)",
  "preferred_layout": "string ('compact' | 'comfortable' | 'spacious')",
  "additional_comments": "string",
  "created_at": "timestamp / ISO string"
}
```

---

## 3. Security Rules (`firestore.rules`)

To enforce the Principle of Least Privilege for anonymous experiment participants:
1. **Public Write-Only**: Allow `create` and `update` on `sessions` so session status can be initialized and finalized.
2. **Append-Only**: Allow `create` on `demographics`, `trial_logs`, and `design_feedback_survey`.
3. **No Public Reads/Deletes**: Disallow `read` and `delete` for public anonymous clients. Data exports are performed via authenticated Admin SDK scripts or Firebase Console.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Sessions: allow write/update by participants
    match /sessions/{sessionId} {
      allow create, update: if true;
      allow read, delete: if false;
    }
    
    // Demographics: allow single write
    match /demographics/{sessionId} {
      allow create: if true;
      allow read, update, delete: if false;
    }
    
    // Trial logs: allow append per trial
    match /trial_logs/{trialId} {
      allow create: if true;
      allow read, update, delete: if false;
    }
    
    // Design feedback: allow single write
    match /design_feedback_survey/{sessionId} {
      allow create: if true;
      allow read, update, delete: if false;
    }
  }
}
```

---

## 4. Data Analysis & CSV Flattening Workflow

Statistical software packages (R, Pandas, SPSS, JASP) require rectangular CSV files (one row per participant for between-subject analysis, or one row per trial for within-subject analysis).

### Python Data Export Script (`scripts/export_data.py`)
Researchers can run the following script with service account credentials to produce analysis-ready CSV files:

```python
import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd

def export_firestore_data():
    cred = credentials.Certificate("serviceAccountKey.json")
    firebase_admin.initialize_app(cred)
    db = firestore.client()

    # Export Sessions
    sessions = [doc.to_dict() for doc in db.collection('sessions').stream()]
    df_sessions = pd.DataFrame(sessions)
    df_sessions.to_csv("sessions_flat.csv", index=False)

    # Export Demographics
    demographics = [doc.to_dict() for doc in db.collection('demographics').stream()]
    df_demo = pd.DataFrame(demographics)
    df_demo.to_csv("demographics_flat.csv", index=False)

    # Export Trial Logs
    trials = [doc.to_dict() for doc in db.collection('trial_logs').stream()]
    df_trials = pd.DataFrame(trials)
    df_trials.to_csv("trial_logs_flat.csv", index=False)

    # Merged Analysis Table (Trials + Demographics + Sessions)
    merged = df_trials.merge(df_sessions, on="session_id", how="left")
    merged = merged.merge(df_demo, on="session_id", how="left")
    merged.to_csv("analysis_trials_long.csv", index=False)
    print("Export complete! Exported analysis_trials_long.csv")

if __name__ == "__main__":
    export_firestore_data()
```

---

## 5. Deployment & Configuration Workflow

1. **Deploy Rules & Indexes**:
   ```bash
   npx firebase-tools deploy --only firestore:rules,firestore:indexes
   ```
2. **Environment Synchronization**:
   Ensure `.env` matches your Firebase project credentials in development, staging, and production.
