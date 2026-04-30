import { Case } from '../models/Case.js';
import { AppError } from '../utils/appError.js';
import { DRUG_CHARACTERIZATION_MAP } from '../constants/referenceData.js';

export function validateCase(caseDoc) {
  const errors = [];
  const doc = toPlainObject(caseDoc);

  if (!hasValue(doc.casenumber)) {
    errors.push({
      field: 'casenumber',
      message: 'Case number is required.'
    });
  }

  if (!hasReporter(doc.primarysource)) {
    errors.push({
      field: 'primarysource',
      message: 'At least one identifiable reporter is required.'
    });
  }

  if (!hasPatient(doc.patient)) {
    errors.push({
      field: 'patient',
      message: 'At least one identifiable patient detail is required.'
    });
  }

  if (!hasReactionOrDeath(doc)) {
    errors.push({
      field: 'reaction',
      message: 'At least one reaction/event or death detail is required.'
    });
  }

  if (!hasSuspectDrug(doc.drugs)) {
    errors.push({
      field: 'drugs',
      message: 'At least one suspect drug with medicinal product name is required.'
    });
  }

  errors.push(...validateRequiredR2Fields(doc));

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function validateCaseForSubmission(caseDoc) {
  const result = validateCase(caseDoc);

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

function hasReporter(primarysource = []) {
  if (!Array.isArray(primarysource)) return false;

  return primarysource.some((reporter) =>
    hasAnyValue(reporter, [
      'reportergivename',
      'reporterfamilyname',
      'reporterorganization',
      'reporterdepartment',
      'reportercity',
      'reportercountry',
      'qualification',
      'reporteremail',
      'reporterphone'
    ])
  );
}

function hasPatient(patient = {}) {
  return hasAnyValue(patient, [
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
  ]);
}

function hasReactionOrDeath(doc) {
  return hasReaction(doc.reaction) || hasDeath(doc.patientdeath);
}

function hasReaction(reaction = []) {
  if (!Array.isArray(reaction)) return false;

  return reaction.some((item) =>
    hasAnyValue(item, [
      'primarysourcereaction',
      'reactionstartdate',
      'reactionoutcome'
    ])
  );
}

function hasDeath(patientdeath = {}) {
  return hasAnyValue(patientdeath, [
    'patientdeathdate',
    'patientdeathreport',
    'patientautopsyyesno',
    'patientdetermineautopsy'
  ]);
}

function hasSuspectDrug(drugs = []) {
  if (!Array.isArray(drugs)) return false;

  return drugs.some((drug) => {
    const isSuspect = drug?.drugcharacterization === DRUG_CHARACTERIZATION_MAP.SUSPECT;
    const hasProductName = hasValue(drug?.medicinalproduct);

    return isSuspect && hasProductName;
  });
}

function validateRequiredR2Fields(doc) {
  const errors = [];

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
    return value === true;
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