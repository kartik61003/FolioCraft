export interface DiffSegment {
  type: 'equal' | 'added' | 'removed';
  text: string;
}

/**
 * Computes a clean word-level diff between original and modified strings.
 * Strips markdown bold/italic markers so diff highlights remain crisp and readable.
 */
export function computeWordDiff(beforeRaw: string, afterRaw: string): DiffSegment[] {
  const clean = (s: string) => s.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1');
  const aTokens = clean(beforeRaw).split(/(\s+)/).filter((t) => t.length > 0);
  const bTokens = clean(afterRaw).split(/(\s+)/).filter((t) => t.length > 0);

  const m = aTokens.length;
  const n = bTokens.length;

  // Fallback for very long inputs to avoid heavy matrix allocation
  if (m * n > 25000) {
    if (clean(beforeRaw) === clean(afterRaw)) {
      return [{ type: 'equal', text: clean(afterRaw) }];
    }
    return [
      { type: 'removed', text: clean(beforeRaw) },
      { type: 'added', text: clean(afterRaw) },
    ];
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (aTokens[i] === bTokens[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const rawSegments: DiffSegment[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (aTokens[i] === bTokens[j]) {
      rawSegments.push({ type: 'equal', text: aTokens[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rawSegments.push({ type: 'removed', text: aTokens[i] });
      i++;
    } else {
      rawSegments.push({ type: 'added', text: bTokens[j] });
      j++;
    }
  }
  while (i < m) {
    rawSegments.push({ type: 'removed', text: aTokens[i++] });
  }
  while (j < n) {
    rawSegments.push({ type: 'added', text: bTokens[j++] });
  }

  // Merge adjacent segments of the same type
  const merged: DiffSegment[] = [];
  for (const seg of rawSegments) {
    const last = merged[merged.length - 1];
    if (last && last.type === seg.type) {
      last.text += seg.text;
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}
