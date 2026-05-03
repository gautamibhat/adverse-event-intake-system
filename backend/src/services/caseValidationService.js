import { AppError } from '../utils/appError.js';
import { getEffectiveFormConfig } from './formConfigService.js';
import {
  evaluateCaseReadiness,
  hasReadinessValue,
  isConfigFieldEnabled
} from './caseReadinessRules.js';

export async function validateCase(caseDoc, formConfig = null) {
  const errors = [];
  const doc = toPlainObject(caseDoc);
  const config = formConfig ?? await getEffectiveFormConfig({ includeDisabled: true });
  const readiness = evaluateCaseReadiness(doc, config);

  if (!hasValue(doc.casenumber)) {
    errors.push({
      field: 'casenumber',
      message: 'Case number is required.'
    });
  }

  if (!readiness.details.identifiableReporter) {
    errors.push({
      field: 'primarysource',
      message: 'At least one identifiable reporter is required.'
    });
  }

  if (!readiness.details.identifiablePatient) {
    errors.push({
      field: 'patient',
      message: 'At least one identifiable patient detail is required.'
    });
  }

  if (!readiness.details.eventOrDeath) {
    errors.push({
      field: 'reaction',
      message: 'At least one reaction/event or death detail is required.'
    });
  }

  if (!readiness.details.suspectProduct) {
    errors.push({
      field: 'drugs',
      message: 'At least one suspect drug with medicinal product name is required.'
    });
  }

  errors.push(...validateRequiredConfigFields(doc, config));
  errors.push(...validateRequiredR2Fields(doc, config));

  return {
    isValid: errors.length === 0,
    errors
  };
}

export async function validateCaseForSubmission(caseDoc, formConfig = null) {
  const result = await validateCase(caseDoc, formConfig);

  if (!result.isValid) {
    throw new AppError('Case validation failed', 400, {
      errors: result.errors
    });
  }

  return result;
}

function validateRequiredR2Fields(doc, config) {
  const errors = [];

  if (
    !isConfigFieldEnabled(config, 'drugs[].drugrecurreadministration') ||
    !isConfigFieldEnabled(config, 'drugs[].drugrecuraction')
  ) {
    return errors;
  }

  const drugs = Array.isArray(doc.drugs) ? doc.drugs : [];

  drugs.forEach((drug, index) => {
    const recurrenceIsYes = drug?.drugrecurreadministration === true;

    if (recurrenceIsYes && !hasReadinessValue(drug?.drugrecuraction)) {
      errors.push({
        field: `drugs[${index}].drugrecuraction`,
        message: 'Drug recurrence action is required when drug readministration recurrence is yes.'
      });
    }
  });

  return errors;
}

function validateRequiredConfigFields(doc, config) {
  const errors = [];

  config.sections.forEach((section) => {
    section.fields
      .filter((field) => field.enabled !== false && field.required === true)
      .forEach((field) => {
        const values = getValuesByConfigPath(doc, field.path);

        if (!values.some((value) => hasValue(value))) {
          errors.push({
            field: field.path,
            message: `${field.label} is required.`
          });
        }
      });
  });

  return errors;
}

function getValuesByConfigPath(source, configPath) {
  const results = [];

  function walk(current, parts) {
    if (!parts.length) {
      results.push(current);
      return;
    }

    const [rawPart, ...rest] = parts;
    const isArray = rawPart.includes('[]');
    const part = rawPart.replace('[]', '');

    if (isArray) {
      const entries = Array.isArray(current?.[part]) ? current[part] : [];
      entries.forEach((entry) => walk(entry, rest));
      return;
    }

    walk(current?.[part], rest);
  }

  walk(source, configPath.split('.'));
  return results;
}

function hasValue(value) {
  return hasReadinessValue(value);
}

function toPlainObject(caseDoc) {
  if (!caseDoc) return {};

  if (typeof caseDoc.toObject === 'function') {
    return caseDoc.toObject();
  }

  return caseDoc;
}
