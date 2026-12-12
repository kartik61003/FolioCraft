import React from 'react';
import { computeWordDiff } from './diff';

/**
 * Safely renders inline **bold** and *italic* markers without raw HTML injection.
 */
export function renderFormattedText(text: string): React.ReactNode {
  if (!text) return null;

  // Match **bold** or *italic*
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function renderDiffText(before: string, after: string): React.ReactNode {
  const segments = computeWordDiff(before, after);
  return segments.map((seg, idx) => {
    if (seg.type === 'added') {
      return (
        <ins
          key={idx}
          className="bg-emerald-100 text-emerald-900 no-underline px-0.5 rounded-xs"
        >
          {seg.text}
        </ins>
      );
    }
    if (seg.type === 'removed') {
      return (
        <del
          key={idx}
          className="bg-rose-100 text-rose-800 line-through px-0.5 rounded-xs"
        >
          {seg.text}
        </del>
      );
    }
    return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
  });
}
