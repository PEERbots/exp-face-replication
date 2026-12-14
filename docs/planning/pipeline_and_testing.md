# Deployment, Testing & Piloting Plan

This document outlines the testing strategies, sandbox verification steps, and CI/CD pipelines needed to transition the experiment from development to a successful live run with **Cloud Firestore**.

---

## 1. Local Development & Mocking

Testing the experiment locally requires mocking the Prolific environment and database connectivity to avoid cluttering production datasets.

### A. Mocking URL Parameters
When running the frontend locally (`npm run dev`), URL parameters will be missing. 
* Implement a **Developer Mode** check. If no query parameters are present and the host is `localhost`, automatically inject default test parameters:
  * `PROLIFIC_PID = "DEV_USER_PID"`
  * `STUDY_ID = "DEV_STUDY_ID"`
  * `SESSION_ID = "DEV_SESSION_ID"`
* This ensures you can walk through the entire experiment loop without error handling blocks firing.

### B. Database Sandbox / Local Emulator
* **Console Fallback Mode**: When environment variables (`VITE_FIREBASE_PROJECT_ID`) are absent or placeholder values, `ExperimentController` safely logs all database operations directly to the browser console.
* **Firebase Local Emulator Suite**: For local offline testing with Firestore rules and triggers, run:
  ```bash
  npx firebase-tools emulators:start --only firestore
  ```
  This emulates Firestore locally, preventing any data writes to production.

---

## 2. CI/CD Deployment Pipeline

To ensure the live experiment matches the codebase state and builds correctly, set up an automated build and deploy pipeline.

### GitHub Actions Workflow (Deploy to Firebase Hosting & Rules)
Create a workflow configuration file (`.github/workflows/deploy.yml`) to build and deploy the app automatically on merge to `main`:

```yaml
name: Deploy Experiment

on:
  push:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4

      - name: Install Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'

      - name: Install Dependencies
        run: npm ci --legacy-peer-deps

      - name: Build App
        run: npm run build
        env:
          VITE_FIREBASE_API_KEY: ${{ secrets.VITE_FIREBASE_API_KEY }}
          VITE_FIREBASE_PROJECT_ID: ${{ secrets.VITE_FIREBASE_PROJECT_ID }}
          VITE_FIREBASE_APP_ID: ${{ secrets.VITE_FIREBASE_APP_ID }}

      - name: Deploy to Firebase Hosting & Firestore Rules
        uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '${{ secrets.GITHUB_TOKEN }}'
          firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
          projectId: your-firebase-project-id
          channelId: live
```

---

## 3. Piloting & Prolific Sandbox Testing

Before spending budget on participant recruitment, run sandbox testing and pilot studies to verify the integration.

### Phase 1: Prolific Sandbox Testing
Prolific provides a **Sandbox Mode** to test study configurations without making actual payments:
1. On the Prolific researcher dashboard, create your study draft.
2. Switch the dashboard toggle to **Sandbox Mode**.
3. Click "Preview Study". This launches your experiment URL with mock query parameters.
4. Complete the study in the preview window.
5. Verify that your application redirects back to the Prolific completion URL.
6. Check Firestore collection `sessions` to ensure the mock participant is listed as `completed`.

### Phase 2: Internal Alpha Testing
* Send the live URL (with custom query parameters appended manually, e.g. `?PROLIFIC_PID=test_colleague`) to 3-5 colleagues.
* Ask them to test on different browsers (Chrome, Safari, Firefox) and intentionally try to break the app (refresh mid-trial, click back buttons).
* Ensure the application handles refreshes gracefully.

### Phase 3: Small-Scale Pilot Study (5-10 participants)
* Once alpha testing passes, launch a small study on Prolific targeting **5 to 10 participants**.
* **Validation check**: Run `python scripts/export_data.py` on the pilot data. Verify that documents flat-map cleanly into `analysis_trials_long.csv` with valid reaction times and non-null Likert scores.
* If everything works as expected, publish the full study to recruit the remaining cohort.
