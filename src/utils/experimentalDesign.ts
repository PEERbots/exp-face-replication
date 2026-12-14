import type { ConditionId } from '../config/experimentConfig';

/**
 * Programmatically generates a balanced Latin Square sequence order for an array of conditions/items.
 * If N is even, it returns N sequences of length N.
 * If N is odd, it returns 2N sequences of length N.
 */
export function generateBalancedLatinSquare<T>(items: T[]): T[][] {
  const n = items.length;
  if (n === 0) return [];
  if (n === 1) return [[items[0]]];

  // 1. Generate the base sequence (Row 0) using Williams' design
  const baseSequence: number[] = [];
  for (let j = 0; j < n; j++) {
    if (j % 2 === 0) {
      baseSequence.push(j / 2);
    } else {
      baseSequence.push(n - (j + 1) / 2);
    }
  }

  // 2. Generate the first N sequences by shifting the base sequence modulo N
  const sequences: number[][] = [];
  for (let i = 0; i < n; i++) {
    const row: number[] = [];
    for (let j = 0; j < n; j++) {
      row.push((baseSequence[j] + i) % n);
    }
    sequences.push(row);
  }

  // 3. If N is odd, double the sequences by appending the reversed sequences
  if (n % 2 !== 0) {
    const reversedSequences: number[][] = [];
    for (let i = 0; i < n; i++) {
      reversedSequences.push([...sequences[i]].reverse());
    }
    sequences.push(...reversedSequences);
  }

  // 4. Map the indices back to the items array
  return sequences.map(row => row.map(index => items[index]));
}

export function getLatinSquareSequenceIndex(participantId: string, items: ConditionId[]): number {
  const sequences = generateBalancedLatinSquare(items);

  let hash = 0;
  for (let i = 0; i < participantId.length; i++) {
    const char = participantId.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to a 32-bit integer
  }

  return Math.abs(hash) % sequences.length;
}

/**
 * Assigns a sequence order deterministically using a participant's identifier.
 * Using a simple hash ensures that refreshes maintain the exact same sequence.
 */
export function getWithinSubjectsSequence(participantId: string, items: ConditionId[]): ConditionId[] {
  const sequences = generateBalancedLatinSquare(items);
  const sequenceIndex = getLatinSquareSequenceIndex(participantId, items);
  return sequences[sequenceIndex];
}

/**
 * Retrieves the Latin Square sequence from localStorage if available,
 * or computes and persists it deterministically.
 */
export function getOrStoreSubjectSequence(participantId: string, items: ConditionId[], storageKey?: string): ConditionId[] {
  const key = storageKey || `vizij_seq_${participantId}`;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as ConditionId[];
        }
      }
    } catch {
      // ignore
    }
  }

  const sequence = getWithinSubjectsSequence(participantId, items);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.setItem(key, JSON.stringify(sequence));
    } catch {
      // ignore
    }
  }
  return sequence;
}

/**
 * Shuffles trials within a specific block using the Fisher-Yates algorithm.
 */
export function shuffleTrials<T>(trials: T[]): T[] {
  const shuffled = [...trials];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
