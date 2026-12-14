# Experimental Design & Condition Control

This document provides guidelines, methodologies, and code examples for setting up both **Within-Subjects** and **Between-Subjects** designs, focusing on our chosen architecture for the `exp-face-replication` study.

---

## 1. Overview of Experimental Designs

| Design Type | Description | Pros | Cons |
| :--- | :--- | :--- | :--- |
| **Within-Subjects** *(Chosen)* | Every participant completes trials under all conditions (e.g., they test Baseline, Guideline V1, and Guideline V2 in sequence). | - High statistical power<br>- Fewer participants required<br>- Controls for individual differences (each user is their own baseline). | - **Order Effects**: Learning, fatigue, or practice effects can skew results if order isn't controlled. |
| **Between-Subjects** | Each participant is randomly assigned to exactly *one* condition (e.g., only Baseline, or only Guideline V1). | - No order/fatigue effects<br>- Shorter session time per participant. | - Requires a much larger sample size to achieve statistical power<br>- Individual variance can mask effects. |

---

## 2. Within-Subjects Study Setup (Our Chosen Plan)

To run a valid within-subjects study, you **must control for order effects**. We do this using a **Balanced Latin Square** to counterbalance the order of conditions across participants.

### A. The Balanced Latin Square Algorithm
If we have $N$ conditions, a balanced Latin Square generates $N$ distinct sequences such that:
1. Every condition appears in every ordinal position (first, second, third, etc.) an equal number of times.
2. Every condition precedes and follows every other condition an equal number of times (controlling for carry-over effects).

For $N = 3$ conditions (Baseline `A`, Guideline V1 `B`, Guideline V2 `C`), we construct the following sequences:
*   **Sequence 0**: `A -> B -> C`
*   **Sequence 1**: `B -> C -> A`
*   **Sequence 2**: `C -> A -> B`

### B. Implementation in TypeScript
Here is a complete utility for assigning a counterbalanced condition sequence to a participant based on their Prolific session/PID:

```typescript
// src/utils/experimentalDesign.ts

// Define condition IDs
export type ConditionId = 'baseline' | 'guideline_v1' | 'guideline_v2';

// Predefined Latin Square sequences
const LATIN_SQUARE_SEQUENCES: ConditionId[][] = [
  ['baseline', 'guideline_v1', 'guideline_v2'],
  ['guideline_v1', 'guideline_v2', 'baseline'],
  ['guideline_v2', 'baseline', 'guideline_v1']
];

/**
 * Assigns a sequence order deterministically using a participant's identifier.
 * Using a hash ensures that refreshes maintain the exact same sequence.
 */
export function getWithinSubjectsSequence(participantId: string): ConditionId[] {
  // Compute a simple hash from the participant ID string
  let hash = 0;
  for (let i = 0; i < participantId.length; i++) {
    const char = participantId.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to a 32-bit integer
  }
  
  const sequenceIndex = Math.abs(hash) % LATIN_SQUARE_SEQUENCES.length;
  return LATIN_SQUARE_SEQUENCES[sequenceIndex];
}

/**
 * Shuffles trials within a specific block to randomize stimulus presentation.
 */
export function shuffleTrials<T>(trials: T[]): T[] {
  const shuffled = [...trials];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
```

### C. React Timeline State Management
Manage the current condition block and trial index using a React reducer or state:

```typescript
// src/components/ExperimentController.tsx
import React, { useState, useEffect } from 'react';
import { getWithinSubjectsSequence, ConditionId } from '../utils/experimentalDesign';

export function ExperimentController({ participantPid }: { participantPid: string }) {
  const [sequence, setSequence] = useState<ConditionId[]>([]);
  const [currentBlockIndex, setCurrentBlockIndex] = useState(0);
  const [currentTrialIndex, setCurrentTrialIndex] = useState(0);

  useEffect(() => {
    // Generate the order sequence for this participant
    const order = getWithinSubjectsSequence(participantPid);
    setSequence(order);
  }, [participantPid]);

  if (sequence.length === 0) return <div>Loading experiment configuration...</div>;

  const currentCondition = sequence[currentBlockIndex];

  const handleNextTrial = () => {
    // Check if block finished (e.g. 8 trials per block)
    if (currentTrialIndex < 7) {
      setCurrentTrialIndex(prev => prev + 1);
    } else {
      // Proceed to next block/condition
      if (currentBlockIndex < sequence.length - 1) {
        setCurrentBlockIndex(prev => prev + 1);
        setCurrentTrialIndex(0);
      } else {
        // All blocks completed -> Proceed to post-survey
        onExperimentComplete();
      }
    }
  };

  return (
    <div>
      <h3>Block {currentBlockIndex + 1} of {sequence.length}</h3>
      <p>Current Visual Setting: {currentCondition}</p>
      {/* Render the specific visual guideline UI based on currentCondition */}
    </div>
  );
}

function onExperimentComplete() {
  console.log("Redirecting to post-survey...");
}
```

---

## 3. Between-Subjects Study Setup (Alternative/Reference)

If the research design changes to a between-subjects study, each participant is assigned to only **one** condition.

### A. Deterministic Hashing Assignment
To assign a participant to a single group, we hash their ID and use the modulo operator to assign them to a condition:

```typescript
// src/utils/betweenSubjects.ts
import sha256 from 'crypto-js/sha256';
import { ConditionId } from './experimentalDesign';

const CONDITIONS: ConditionId[] = ['baseline', 'guideline_v1', 'guideline_v2'];

export function assignBetweenSubjectsCondition(participantId: string): ConditionId {
  const hash = sha256(participantId).toString();
  const hashInt = parseInt(hash.substring(0, 8), 16);
  const index = hashInt % CONDITIONS.length;
  return CONDITIONS[index];
}
```

### B. React Routing Branch
Based on the assigned condition, render the specific trial interface:

```typescript
// src/components/BetweenSubjectsController.tsx
import React, { useMemo } from 'react';
import { assignBetweenSubjectsCondition } from '../utils/betweenSubjects';

export function BetweenSubjectsController({ participantPid }: { participantPid: string }) {
  // Deterministically assign condition once on mount
  const assignedCondition = useMemo(() => {
    return assignBetweenSubjectsCondition(participantPid);
  }, [participantPid]);

  return (
    <div>
      <h2>Testing Group: {assignedCondition}</h2>
      {/* 
        Participant only runs a single sequence of trials 
        with the assignedCondition styling applied globally.
      */}
    </div>
  );
}
```

---

## 4. Database Log Comparison

| Design Type | Database Write Pattern |
| :--- | :--- |
| **Within-Subjects** | The `sessions` table contains `status='completed'`, but does not specify a single condition. Each row in the `trial_logs` table **must** explicitly log the `condition_name` (e.g., trial 1 is `baseline`, trial 9 is `guideline_v1`, etc.) so they can be separated during statistical analysis. |
| **Between-Subjects** | The `sessions` table contains a `condition_name` column (e.g., `baseline`). The `trial_logs` table does not need to record the condition for every trial row since it is uniform for that participant session. |
