# Prolific Integration & Participant Flow Plan

This document details the configuration required on both the **Prolific Platform** and our **Custom Experiment Application** to ensure seamless participant tracking, data matching, and automated payouts.

---

## 1. Setup on the Prolific Platform (Researcher Dashboard)

To set up the study on Prolific, log in to your researcher account and configure a new study with the following settings:

### A. Study Details & Pricing
*   **Study Title & Description**: Keep titles objective to avoid bias. Outline what tasks participants will perform (e.g., "Interactive design interface visual evaluation").
*   **Estimated Completion Time**: Estimate conservatively. If the study takes 15 minutes, set it to 15.
*   **Reward**: Prolific enforces an ethical minimum payment rate (currently £9.00 / $12.00 per hour). Ensure your reward matches or exceeds this based on estimated completion time.

### B. Audience & Prescreeners
Use Prolific's built-in prescreening filters to target your specific participant pool. Recommended screener groups for visual design experiments:
*   **Primary Language**: English (if instructions are only in English).
*   **Vision**: Normal or corrected-to-normal vision (if color/resolution are critical variables).
*   **Device Compatibility**: Under **Device compatibility**, uncheck mobile/tablet if the experiment requires a physical mouse or large screen.

### C. Study Link (URL Parameters)
1.  Select **"I'll use URL parameters"** under the "How participants find your study" section.
2.  Provide the URL of your hosted web application (e.g., `https://exp-vizij.web.app/`).
3.  Prolific will automatically generate the appended parameters. Make sure it looks like this:
    ```
    https://exp-vizij.web.app/?PROLIFIC_PID={{%PROLIFIC_PID%}}&STUDY_ID={{%STUDY_ID%}}&SESSION_ID={{%SESSION_ID%}}
    ```
    *   `{{%PROLIFIC_PID%}}`: The participant's unique Prolific identifier.
    *   `{{%STUDY_ID%}}`: The unique ID of the Prolific study.
    *   `{{%SESSION_ID%}}`: The unique ID for this specific participant's session.

### D. Study Completion
1.  Under "Study completion", select **"Redirection (recommended)"**.
2.  Prolific will generate a unique **Completion Code** (e.g., `C1234567`) and a corresponding redirect URL:
    ```
    https://app.prolific.com/submissions/complete?cc=YOUR_COMPLETION_CODE
    ```
3.  Copy this URL. You will save this in your application environment configuration.

---

## 2. Setup in the Web Application

Our custom application needs to parse the URL parameters, enforce eligibility rules, and redirect participants back upon completion.

### A. Extracting URL Parameters (React/JS Hook)
Create a hook or utility function to extract and store the parameters in local state or a React Context:

```typescript
// src/hooks/useProlificParams.ts
import { useState, useEffect } from 'react';

export interface ProlificParams {
  prolificPid: string | null;
  studyId: string | null;
  sessionId: string | null;
  isLocalPreview: boolean;
}

export function useProlificParams(): ProlificParams {
  const [params, setParams] = useState<ProlificParams>({
    prolificPid: null,
    studyId: null,
    sessionId: null,
    isLocalPreview: false
  });

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const pid = searchParams.get('PROLIFIC_PID');
    const study = searchParams.get('STUDY_ID');
    const session = searchParams.get('SESSION_ID');

    setParams({
      prolificPid: pid,
      studyId: study,
      sessionId: session,
      // If run locally or without params, flag as local preview
      isLocalPreview: !pid && !study && !session
    });
  }, []);

  return params;
}
```

### B. Device & Screen Enforcements
Before showing the consent form, run client-side checks to ensure compatibility:
1.  **Device Check**: Detect user-agent or touch interfaces. If mobile is detected but desktop is required, block progress and display:
    > "This experiment requires a keyboard and mouse. Please open this link on a desktop computer to participate."
2.  **Screen Resolution**: Check `window.innerWidth` and `window.innerHeight`. If screen width is less than 1024px, show a warning to maximize the browser window.

### C. Attention Check Implementation
To ensure data quality, implement standard **Instructional Manipulation Checks (IMCs)**.
*   **Survey Attention Check**: In the demographics or post-task survey, insert an item like:
    > *"For this question, please select the 'Highly Disagree' option. This is an attention check to ensure you are reading the questions."*
*   **Task Attention Check**: During the main visual trials, include a trivial trial (e.g., a massive, obvious button that says "Do not click this button; wait 3 seconds instead").
*   **Failure Threshold**: If a participant fails $\ge 2$ attention checks:
    *   Immediately end the experiment.
    *   Show a polite screen explaining that they failed the quality checks.
    *   Instruct them to close the window and **"Return"** their submission on Prolific so they do not receive a rejection mark on their account.

### D. Redirection Back to Prolific
Upon finishing the final post-task questionnaire:
1.  Ensure all data is successfully written to the database (and confirmed by a database transaction).
2.  Show a "Finish and Submit" button.
3.  Redirect the user using `window.location.href`:
    ```typescript
    const completionCode = "C1234567"; // Loaded from config/env
    window.location.href = `https://app.prolific.com/submissions/complete?cc=${completionCode}`;
    ```
