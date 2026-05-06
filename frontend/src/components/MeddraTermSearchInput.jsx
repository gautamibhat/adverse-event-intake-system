import { useEffect, useRef, useState } from 'react';
import { searchMeddraTerms } from '../api/referenceApi.js';

const INPUT_CLASS =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60';

export default function MeddraTermSearchInput({
  fieldPath,
  label,
  lookupType = 'reaction',
  onChange,
  required = false,
  value = ''
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [status, setStatus] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const requestIdRef = useRef(0);
  const selectedValueRef = useRef('');

  function updateValue(nextValue) {
    if (String(nextValue || '').trim() !== selectedValueRef.current) {
      selectedValueRef.current = '';
    }

    onChange(fieldPath, nextValue);
  }

  function selectSuggestion(suggestion) {
    selectedValueRef.current = suggestion.term.trim();
    requestIdRef.current += 1;
    updateValue(suggestion.term);
    setSuggestions([]);
    setStatus('');
    setActiveIndex(-1);
  }

  useEffect(() => {
    const query = String(value || '').trim();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (query.length < 2) {
      setSuggestions([]);
      setStatus('');
      setActiveIndex(-1);
      return undefined;
    }

    if (query === selectedValueRef.current) {
      setSuggestions([]);
      setStatus('');
      setActiveIndex(-1);
      return undefined;
    }

    setStatus('Searching openFDA FAERS terms...');

    const timeout = setTimeout(async () => {
      try {
        const result = await searchMeddraTerms(query, lookupType, 10);

        if (requestIdRef.current !== requestId) {
          return;
        }

        const nextSuggestions = result?.results || [];
        setSuggestions(nextSuggestions);
        setActiveIndex(nextSuggestions.length ? 0 : -1);
        setStatus(nextSuggestions.length ? '' : 'No lookup matches found. You can continue entering this manually.');
      } catch (_error) {
        if (requestIdRef.current !== requestId) {
          return;
        }

        setSuggestions([]);
        setActiveIndex(-1);
        setStatus('Lookup unavailable. You can continue entering this manually.');
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [lookupType, value]);

  function handleKeyDown(event) {
    if (!suggestions.length) {
      if (event.key === 'Enter') {
        event.preventDefault();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((current) => Math.min(current + 1, suggestions.length - 1));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      selectSuggestion(suggestions[Math.max(activeIndex, 0)]);
      return;
    }

    if (event.key === 'Escape') {
      setSuggestions([]);
      setStatus('');
      setActiveIndex(-1);
    }
  }

  return (
    <>
      <input
        aria-label={label}
        aria-required={required}
        autoComplete="off"
        className={INPUT_CLASS}
        data-field-path={fieldPath}
        onBlur={() => setTimeout(() => setSuggestions([]), 120)}
        onChange={(event) => updateValue(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Start typing to search openFDA FAERS terms"
        type="text"
        value={value}
      />

      {suggestions.length ? (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-lg border border-border bg-card p-1 shadow-lg">
          {suggestions.map((suggestion, index) => (
            <button
              className={`flex w-full flex-col items-start rounded-md px-3 py-2 text-left text-sm hover:bg-muted ${index === activeIndex ? 'bg-muted' : ''}`}
              key={`${suggestion.lookupType}-${suggestion.term}-${suggestion.count}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectSuggestion(suggestion)}
              type="button"
            >
              <span className="font-medium text-foreground">{suggestion.term}</span>
              <span className="text-xs text-muted-foreground">
                {suggestion.meddraLevel} | {suggestion.source} | {suggestion.count.toLocaleString()} reports
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {status ? <p className="text-xs text-muted-foreground">{status}</p> : null}
    </>
  );
}
