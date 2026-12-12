import React, { useRef } from 'react';
import { Bold, Italic, RemoveFormatting } from 'lucide-react';

interface RichTextFieldProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  label?: string;
  singleLine?: boolean;
}

export const RichTextField: React.FC<RichTextFieldProps> = ({
  value,
  onChange,
  placeholder,
  rows = 2,
  label,
  singleLine = false,
}) => {
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const applyWrap = (marker: '**' | '*') => {
    const el = inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;

    if (start === end) {
      // Insert marker pair and place cursor inside
      const next = value.slice(0, start) + marker + marker + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + marker.length, start + marker.length);
      });
      return;
    }

    const selected = value.slice(start, end);
    const len = marker.length;
    const before = value.slice(Math.max(0, start - len), start);
    const after = value.slice(end, end + len);

    let nextValue: string;
    let nextStart: number;
    let nextEnd: number;

    // Toggle off if already wrapped
    if (selected.startsWith(marker) && selected.endsWith(marker) && selected.length > len * 2) {
      const unwrapped = selected.slice(len, -len);
      nextValue = value.slice(0, start) + unwrapped + value.slice(end);
      nextStart = start;
      nextEnd = start + unwrapped.length;
    } else if (before === marker && after === marker) {
      nextValue = value.slice(0, start - len) + selected + value.slice(end + len);
      nextStart = start - len;
      nextEnd = end - len;
    } else {
      nextValue = value.slice(0, start) + marker + selected + marker + value.slice(end);
      nextStart = start + len;
      nextEnd = end + len;
    }

    onChange(nextValue);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextStart, nextEnd);
    });
  };

  const clearFormatting = () => {
    const el = inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (start === end) {
      onChange(value.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1'));
      return;
    }
    const selected = value.slice(start, end);
    const cleaned = selected.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1');
    onChange(value.slice(0, start) + cleaned + value.slice(end));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      applyWrap('**');
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      applyWrap('*');
    } else if (singleLine && e.key === 'Enter') {
      e.preventDefault();
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        {label ? (
          <span className="text-xs font-medium text-slate-600">{label}</span>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyWrap('**');
            }}
            title="Bold selected text (Ctrl/Cmd+B)"
            className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-600 hover:bg-white hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyWrap('*');
            }}
            title="Italic selected text (Ctrl/Cmd+I)"
            className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-600 hover:bg-white hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              clearFormatting();
            }}
            title="Strip bold/italic formatting"
            className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-white hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <RemoveFormatting className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <textarea
        ref={inputRef}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none leading-relaxed resize-y"
      />
    </div>
  );
};
