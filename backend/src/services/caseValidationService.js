import { Case } from '../models/Case.js';
import { AppError } from '../utils/appError.js';
import { DRUG_CHARACTERIZATION_MAP } from '../constants/referenceData.js';
import { getEffectiveFormConfig, isFieldEnabled } from './formConfigService.js';

export async function validateCase(caseDoc) {
  const errors = [];
  const doc = toPlainObject(caseDoc);
  const config = await getEffectiveFormConfig({ includeDisabled: true });

  if (!hasValue(doc.casenumber)) {
    errors.push({
      field: 'casenumber',
      message: 'Case number is required.'
    });
  }

  if (!await hasReporter(doc.primarysource)) {
    errors.push({
      field: 'primarysource',
      message: 'At least one identifiable reporter is required.'
    });
  }

  if (!await hasPatient(doc.patient)) {
    errors.push({
      field: 'patient',
      message: 'At least one identifiable patient detail is required.'
    });
  }

  if (!await hasReactionOrDeath(doc)) {
    errors.push({
      field: 'reaction',
      message: 'At least one reaction/event or death detail is required.'
    });
  }

  if (!await hasSuspectDrug(doc.drugs)) {
    errors.push({
      field: 'drugs',
      message: 'At least one suspect drug with medicinal product name is required.'
    });
  }

  errors.push(...validateRequiredConfigFields(doc, config));
  errors.push(...await validateRequiredR2Fields(doc));

  return {
    isValid: errors.length === 0,
    errors
  };
}

export async function validateCaseForSubmission(caseDoc) {
  const result = await validateCase(caseDoc);

  if (!result.isValid) {
    throw new AppError('Case validation failed', 400, {
      errors: result.errors
    });
  }

  return result;
}

export async function validateCaseById(caseId) {
  const caseDoc = await Case.findOne({ casenumber: caseId });

  if (!caseDoc) {
    throw new AppError('Case not found', 404);
  }

  return validateCase(caseDoc);
}

async function hasReporter(primarysource = []) {
  if (!Array.isArray(primarysource)) return false;

  const fields = await enabledFieldNames([
    'reportergivename',
    'reporterfamilyname',
    'reporterorganization',
    'reporterdepartment',
    'reportercity',
    'reportercountry',
    'qualification',
    'reporteremail',
    'reporterphone'
  ], 'primarysource[].');

  return primarysource.some((reporter) => hasAnyValue(reporter, fields));
}

async function hasPatient(patient = {}) {
  return hasAnyValue(patient, await enabledFieldNames([
    'patientinitial',
    'patientgivename',
    'patientfamilyname',
    'patientgpmedicalrecordnumber',
    'patientspecialistrecordnumber',
    'patienthospitalrecordnumber',
    'patientinvestigationnumber',
    'patientbirthdate',
    'patientonsetage',
    'patientagegroup',
    'patientsex'
  ], 'patient.'));
}

async function hasReactionOrDeath(doc) {
  return await hasReaction(doc.reaction) || await hasDeath(doc.patientdeath);
}

async function hasReaction(reaction = []) {
  if (!Array.isArray(reaction)) return false;

  const fields = await enabledFieldNames([
    'primarysourcereaction',
    'reactionstartdate',
    'reactionoutcome'
  ], 'reaction[].');

  return reaction.some((item) => hasAnyValue(item, fields));
}

async function hasDeath(patientdeath = {}) {
  return hasAnyValue(patientdeath, await enabledFieldNames([
    'patientdeathdate',
    'patientdeathreport',
    'patientautopsyyesno',
    'patientdetermineautopsy'
  ], 'patientdeath.'));
}

async function hasSuspectDrug(drugs = []) {
  if (!Array.isArray(drugs)) return false;

  const characterizationEnabled = await isFieldEnabled('drugs[].drugcharacterization');
  const productEnabled = await isFieldEnabled('drugs[].medicinalproduct');

  if (!characterizationEnabled || !productEnabled) {
    return true;
  }

  return drugs.some((drug) => {
    const isSuspect = drug?.drugcharacterization === DRUG_CHARACTERIZATION_MAP.SUSPECT;
    const hasProductName = hasValue(drug?.medicinalproduct);

    return isSuspect && hasProductName;
  });
}

async function validateRequiredR2Fields(doc) {
  const errors = [];

  if (!await isFieldEnabled('drugs[].drugrecurreadministration') ||
      !await isFieldEnabled('drugs[].drugrecuraction')) {
    return errors;
  }

  const drugs = Array.isArray(doc.drugs) ? doc.drugs : [];

  drugs.forEach((drug, index) => {
    const recurrenceIsYes = drug?.drugrecurreadministration === true;

    if (recurrenceIsYes && !hasValue(drug?.drugrecuraction)) {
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

async function enabledFieldNames(fieldNames, prefix) {
  const checks = await Promise.all(
    fieldNames.map(async (fieldName) => ({
      fieldName,
      enabled: await isFieldEnabled(`${prefix}${fieldName}`)
    }))
  );

  return checks.filter((check) => check.enabled).map((check) => check.fieldName);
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

function hasAnyValue(source = {}, fieldNames = []) {
  return fieldNames.some((fieldName) => hasValue(source?.[fieldName]));
}

function hasValue(value) {
  if (value === undefined || value === null) return false;

  if (typeof value === 'string') {
    const cleanValue = value.trim().toLowerCase();
    return cleanValue !== '' && cleanValue !== 'unknown';
  }

  if (typeof value === 'number') {
    return Number.isFinite(value);
  }

  if (typeof value === 'boolean') {
    return true;
  }

  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }

  return true;
}

function toPlainObject(caseDoc) {
  if (!caseDoc) return {};

  if (typeof caseDoc.toObject === 'function') {
    return caseDoc.toObject();
  }

  return caseDoc;
}
