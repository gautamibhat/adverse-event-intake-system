import { useEffect, useRef, useState } from 'react';
import { lookupDrugReference } from '../api/referenceApi.js';
import { FORM_FALLBACK_LABELS } from '../constants/formText.js';
import { getValueByPath } from '../utils/formPathUtils.js';
import MeddraTermSearchInput from './MeddraTermSearchInput.jsx';

const FIELD_CONTROL_INPUT =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60';

const FIELD_CONTROL_TEXTAREA =
  'min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60';

function isLongTextField(field) {
  const path = field.path || '';
  const name = field.name || '';
  return (
    path.includes('medicalcomment') ||
    path.includes('patientmedicalhistorytext') ||
    path.includes('narrativeincludeclinical') ||
    path.includes('parentmedicalrelevanttext') ||
    path.includes('primarysourcereaction') ||
    name === 'patientmedicalhistorytext' ||
    name === 'narrativeincludeclinical' ||
    name === 'parentmedicalrelevanttext' ||
    name === 'medicalcomment' ||
    name === 'primarysourcereaction'
  );
}

function fieldWrapperClass(field) {
  return `flex flex-col space-y-1.5${isLongTextField(field) ? ' md:col-span-2 xl:col-span-3' : ''}`;
}

function normalizeInputValue(field, rawValue) {
  if (field.dataType === 'number') {
    return rawValue === '' ? '' : Number(rawValue);
  }

  if (field.dataType === 'boolean') {
    if (rawValue === 'true') return true;
    if (rawValue === 'false') return false;
    return null;
  }

  return rawValue;
}

function formatDateInputValue(value) {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value.slice(0, 10);
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  return '';
}

function getTodayDateInputValue() {
  const now = new Date();
  const timezoneOffsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - timezoneOffsetMs).toISOString().slice(0, 10);
}

function getEarliestDateInputValue() {
  const today = new Date(`${getTodayDateInputValue()}T00:00:00.000Z`);
  today.setUTCFullYear(today.getUTCFullYear() - 120);
  return today.toISOString().slice(0, 10);
}

function isFutureDateInputValue(value) {
  return Boolean(value) && value > getTodayDateInputValue();
}

function isTooOldDateInputValue(value) {
  return Boolean(value) && value < getEarliestDateInputValue();
}

function isValidDateInputValue(value) {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getDateValidationMessage(input) {
  if (input.validity.badInput || !isValidDateInputValue(input.value)) {
    return 'Enter a valid date.';
  }

  if (isFutureDateInputValue(input.value)) {
    return 'Future dates are not allowed.';
  }

  if (isTooOldDateInputValue(input.value)) {
    return 'Dates cannot be earlier than 120 years ago.';
  }

  return '';
}

function isFieldRequired(field) {
  if (field.required === true || field.required === 1) return true;
  if (typeof field.required === 'string') {
    const normalized = field.required.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'y';
  }
  return false;
}

function FieldLabel({ field }) {
  return (
    <span className="text-sm font-medium text-foreground">
      {field.label}
      {isFieldRequired(field) ? (
        <>
          <span className="ml-1 text-red-600" aria-hidden="true">*</span>
          <span className="sr-only"> required</span>
        </>
      ) : null}
    </span>
  );
}

function isDrugLookupField(field) {
  const normalizedPath = String(field.path || '').replace(/\[\d+\]/g, '[]');
  return normalizedPath.endsWith('.drugname') || normalizedPath.endsWith('.medicinalproduct');
}

function buildDrugSuggestions(result) {
  const suggestions = [];
  const seen = new Set();

  function addSuggestion(name, sourceLabel, detail = '') {
    const cleanName = String(name || '').trim();
    const key = cleanName.toLowerCase();

    if (!cleanName || seen.has(key)) {
      return;
    }

    seen.add(key);
    suggestions.push({
      name: cleanName,
      sourceLabel,
      detail
    });
  }

  (result?.sources || []).forEach((source) => {
    if (source.status !== 'ok') {
      return;
    }

    if (source.id === 'rxnorm') {
      (source.items || []).forEach((item) =>
        addSuggestion(item.name, source.label, item.rxcui ? `RXCUI ${item.rxcui}` : '')
      );
      return;
    }

    (source.items || []).forEach((item) => {
      addSuggestion(item.brandName, source.label, item.manufacturer);
      addSuggestion(item.genericName, source.label, item.manufacturer);
      addSuggestion(item.substanceName, source.label, item.manufacturer);
    });
  });

  return suggestions.slice(0, 8);
}

function DrugLookupField({ field, value, onChange }) {
  const [suggestions, setSuggestions] = useState([]);
  const [status, setStatus] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const requestIdRef = useRef(0);
  const selectedValueRef = useRef('');

  function updateValue(nextValue) {
    if (String(nextValue || '').trim() !== selectedValueRef.current) {
      selectedValueRef.current = '';
    }

    onChange(field.path, nextValue);
  }

  function selectSuggestion(suggestion) {
    selectedValueRef.current = suggestion.name.trim();
    requestIdRef.current += 1;
    updateValue(suggestion.name);
    setSuggestions([]);
    setStatus('');
    setActiveIndex(-1);
  }

  useEffect(() => {
    const query = String(value || '').trim();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (query.length < 3) {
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

    setStatus('Searching drug references...');

    const timeout = setTimeout(async () => {
      try {
        const result = await lookupDrugReference(query);

        if (requestIdRef.current !== requestId) {
          return;
        }

        const nextSuggestions = buildDrugSuggestions(result);
        setSuggestions(nextSuggestions);
        setActiveIndex(nextSuggestions.length ? 0 : -1);
        setStatus(nextSuggestions.length ? '' : 'No external drug matches found.');
      } catch (error) {
        if (requestIdRef.current !== requestId) {
          return;
        }

        setSuggestions([]);
        setActiveIndex(-1);
        setStatus('External drug lookup is unavailable.');
      }
    }, 350);

    return () => clearTimeout(timeout);
  }, [field.path, value]);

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
    <div className={`${fieldWrapperClass(field)} relative`}>
      <label className="flex flex-col space-y-1.5">
        <FieldLabel field={field} />
        <input
          autoComplete="off"
          aria-required={isFieldRequired(field)}
          className={FIELD_CONTROL_INPUT}
          data-field-path={field.path}
          onBlur={() => setTimeout(() => setSuggestions([]), 120)}
          onChange={(event) => updateValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Start typing a drug name"
          type="text"
          value={value}
        />
      </label>

      {suggestions.length ? (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-lg border border-border bg-card p-1 shadow-lg">
          {suggestions.map((suggestion, index) => (
            <button
              className={`flex w-full flex-col items-start rounded-md px-3 py-2 text-left text-sm hover:bg-muted ${index === activeIndex ? 'bg-muted' : ''}`}
              key={`${suggestion.name}-${suggestion.sourceLabel}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectSuggestion(suggestion)}
              type="button"
            >
              <span className="font-medium text-foreground">{suggestion.name}</span>
              <span className="text-xs text-muted-foreground">
                {[suggestion.sourceLabel, suggestion.detail].filter(Boolean).join(' | ')}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {status ? <p className="text-xs text-muted-foreground">{status}</p> : null}
    </div>
  );
}

export default function FieldRenderer({ field, values, onChange }) {
  const value = getValueByPath(values, field.path);

  function handleChange(event) {
    if (field.component === 'date') {
      const dateValidationMessage = getDateValidationMessage(event.target);
      if (dateValidationMessage) {
        event.target.setCustomValidity(dateValidationMessage);
        event.target.reportValidity();
        return;
      }

      event.target.setCustomValidity('');
    }

    event.target.setCustomValidity('');
    const nextValue = normalizeInputValue(field, event.target.value);
    onChange(field.path, nextValue);
  }

  if (field.component === 'dropdown') {
    return (
      <label className={fieldWrapperClass(field)}>
        <FieldLabel field={field} />

        <select
          aria-required={isFieldRequired(field)}
          className={FIELD_CONTROL_INPUT}
          data-field-path={field.path}
          value={value}
          onChange={handleChange}
        >
          <option value="">{FORM_FALLBACK_LABELS.select}</option>

          {(field.options || []).map((option) => {
            const optionValue =
              typeof option === 'object' ? option.value : option;

            const optionLabel =
              typeof option === 'object' ? option.label : option;

            return (
              <option key={String(optionValue)} value={optionValue}>
                {optionLabel}
              </option>
            );
          })}
        </select>
      </label>
    );
  }

  if (field.component === 'radio') {
    return (
      <fieldset
        className={`flex flex-col gap-3${isLongTextField(field) ? ' md:col-span-2 xl:col-span-3' : ''}`}
      >
        <legend>
          <FieldLabel field={field} />
        </legend>

        {(field.options || []).map((option) => {
          const optionValue =
            typeof option === 'object' ? option.value : option;

          const optionLabel =
            typeof option === 'object' ? option.label : option;

          return (
            <label key={String(optionValue)} className="flex items-center gap-2 text-sm text-foreground">
              <input
                aria-required={isFieldRequired(field)}
                className="h-4 w-4 shrink-0 border-input accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                data-field-path={field.path}
                type="radio"
                name={field.path}
                value={String(optionValue)}
                checked={String(value) === String(optionValue)}
                onChange={handleChange}
              />
              {optionLabel}
            </label>
          );
        })}
      </fieldset>
    );
  }

  if (field.component === 'date') {
    return (
      <label className={fieldWrapperClass(field)}>
        <FieldLabel field={field} />

        <input
          aria-required={isFieldRequired(field)}
          className={FIELD_CONTROL_INPUT}
          data-field-path={field.path}
          max={getTodayDateInputValue()}
          min={getEarliestDateInputValue()}
          onInvalid={(event) => {
            event.target.setCustomValidity(getDateValidationMessage(event.target) || 'Enter a valid date.');
          }}
          onInput={(event) => {
            event.target.setCustomValidity(getDateValidationMessage(event.target));
          }}
          type="date"
          value={formatDateInputValue(value)}
          onChange={handleChange}
        />
      </label>
    );
  }

  if (field.component === 'number') {
    return (
      <label className={fieldWrapperClass(field)}>
        <FieldLabel field={field} />

        <input
          aria-required={isFieldRequired(field)}
          className={FIELD_CONTROL_INPUT}
          data-field-path={field.path}
          type="number"
          value={value}
          onChange={handleChange}
        />
      </label>
    );
  }

  if (field.component === 'meddra-term-search') {
    return (
      <div className={`${fieldWrapperClass(field)} relative`}>
        <FieldLabel field={field} />
        <MeddraTermSearchInput
          fieldPath={field.path}
          label={field.label}
          lookupType={field.lookupType || 'reaction'}
          onChange={onChange}
          required={isFieldRequired(field)}
          value={value}
        />
      </div>
    );
  }

  if (field.component === 'text' && isLongTextField(field)) {
    return (
      <label className={fieldWrapperClass(field)}>
        <FieldLabel field={field} />

        <textarea
          aria-required={isFieldRequired(field)}
          className={FIELD_CONTROL_TEXTAREA}
          data-field-path={field.path}
          rows={6}
          value={value}
          onChange={handleChange}
        />
      </label>
    );
  }

  if (field.component === 'text' && isDrugLookupField(field)) {
    return (
      <DrugLookupField
        field={field}
        value={value}
        onChange={onChange}
      />
    );
  }

  return (
    <label className={fieldWrapperClass(field)}>
      <FieldLabel field={field} />

      <input
        aria-required={isFieldRequired(field)}
        className={FIELD_CONTROL_INPUT}
        data-field-path={field.path}
        type="text"
        value={value}
        onChange={handleChange}
      />
    </label>
  );
}
