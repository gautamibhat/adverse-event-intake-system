


export const CASE_STATUS_MAP = {SUBMITTED: 'Submitted', INCOMPLETE: 'Incomplete', READY_FOR_SAFETY_REVIEW: 'Ready for safety review', READY_FOR_REG_MAPPING: 'Ready for reg mapping', MINIMUM_VALID: 'Minimum valid'};
export const GESTATION_PERIOD_UNITS_MAP = {MONTH: 'Month', WEEK: 'Week', DAY: 'Day', TRIMESTER: 'Trimester'};
export const REPORTER_TITLES_MAP = {DR: 'Dr.', MR: 'Mr.', MS: 'Ms.', MRS: 'Mrs.', MISS: 'Miss', MX: 'Mx.', PROF: 'Prof.', OTHER: 'Other', UNKNOWN: 'Unknown'};
export const AGE_UNITS_MAP = {DECADE: 'Decade', YEAR: 'Year', MONTH: 'Month', WEEK: 'Week', DAY: 'Day', HOUR: 'Hour'};
export const AGE_GROUPS_MAP = {NEONATE: 'Neonate', INFANT: 'Infant', CHILD: 'Child', ADOLESCENT: 'Adolescent', ADULT: 'Adult', ELDERLY: 'Elderly'};
export const SEX_OPTIONS_MAP = {FEMALE: 'Female', MALE: 'Male', UNKNOWN: 'Unknown', NOT_SPECIFIED: 'Not specified'};
export const E2B_DATE_FORMATS_MAP = [];
export const REPORTER_QUALIFICATION_MAP = {PHYSICIAN: 'Physician', PHARMACIST: 'Pharmacist', OTHER_HCP: 'Other HCP', LAWYER: 'Lawyer', CONSUMER_NON_HCP: 'Consumer/non-HCP'};
export const STUDY_TYPES_MAP = {CLINICAL_TRIAL: 'Clinical trial', INDIVIDUAL_PATIENT_USE: 'Individual patient use', OTHER_STUDY: 'Other study'};
export const YES_NO_UNKNOWN_MAP = {YES: 'Yes', NO: 'No', UNKNOWN: 'Unknown'};
export const DRUG_CHARACTERIZATION_MAP = {SUSPECT: 'Suspect', CONCOMITANT: 'Concomitant', INTERACTING: 'Interacting'};
export const ACTION_TAKEN_MAP = {WITHDRAWN: 'Withdrawn', DOSE_REDUCED: 'Dose reduced', DOSE_INCREASED: 'Dose increased', UNCHANGED: 'Unchanged', UNKNOWN: 'Unknown', NA: 'N/A'};
export const REACTION_OUTCOMES_MAP = {RECOVERED: 'Recovered', RECOVERING: 'Recovering', NOT_RECOVERED: 'Not recovered', RECOVERED_WITH_SEQUELAE: 'Recovered w/sequelae', FATAL: 'Fatal', UNKNOWN: 'Unknown'};
export const REPORT_TYPES_MAP = {SPONTANEOUS: 'Spontaneous', STUDY: 'Study', OTHER: 'Other', UNKNOWN: 'Unknown'};
export const YES_NO_MAP = {YES: 'Yes', NO: 'No'};
export const DURATION_UNITS_MAP = {YEAR: 'Year', MONTH: 'Month', WEEK: 'Week', DAY: 'Day', HOUR: 'Hour', MINUTE: 'Minute', SECOND: 'Second'};
export const DRUG_ADMINISTRATION_ROUTES_MAP = {AURICULAR: 'Auricular (otic)', BUCCAL: 'Buccal', CUTANEOUS: 'Cutaneous', DENTAL: 'Dental', ENDOCERVICAL: 'Endocervical', ENDOSINUSIAL: 'Endosinusial', ENDOTRACHEAL: 'Endotracheal', EPIDURAL: 'Epidural', EXTRA_AMNIOTIC: 'Extra-amniotic', HEMODIALYSIS: 'Hemodialysis', INTRA_CORPUS_CAVERNOSUM: 'Intra corpus cavernosum', INTRA_AMNIOTIC: 'Intra-amniotic', INTRA_ARTERIAL: 'Intra-arterial', INTRA_ARTICULAR: 'Intra-articular', INTRA_UTERINE: 'Intra-uterine', INTRACARDIAC: 'Intracardiac', INTRACAVERNOSOUS: 'Intracavernous', INTRACEREBRAL: 'Intracerebral', INTRACERVICAL: 'Intracervical', INTRACISTERNAL: 'Intracisternal', INTRACORNEAL: 'Intracorneal', INTRACORONARY: 'Intracoronary', INTRADERMAL: 'Intradermal', INTRADISCAL: 'Intradiscal (intraspinal)', INTRAHEPATIC: 'Intrahepatic', INTRALESIONAL: 'Intralesional', INTRALYMPHATIC: 'Intralymphatic', INTRAMEDULLAR: 'Intramedullar (bone marrow)', INTRAMENINGEAL: 'Intrameningeal', INTRAMUSCULAR: 'Intramuscular', INTRAOCULAR: 'Intraocular', INTRAPERICARDIAL: 'Intrapericardial', INTRAPERITONEAL: 'Intraperitoneal', INTRAPLEURAL: 'Intrapleural', INTRASYNOVIAL: 'Intrasynovial', INTRATUMOR: 'Intratumor', INTRATHECAL: 'Intrathecal', INTRATHORACIC: 'Intrathoracic', INTRATRACHEAL: 'Intratracheal', INTRAVENOUS_BOLUS: 'Intravenous bolus', INTRAVENOUS_DRIP: 'Intravenous drip', INTRAVENOUS_NOT_OTHERWISE_SPECIFIED: 'Intravenous (not otherwise specified)', INTRAVESICAL: 'Intravesical', IONTOPHORESIS: 'Iontophoresis', NASAL: 'Nasal', OCCLUSIVE_DRESSING_TECHNIQUE: 'Occlusive dressing technique', OPHTHALMIC: 'Ophthalmic', ORAL: 'Oral', OROPHARINGEAL: 'Oropharingeal', OTHER: 'Other', PARENTERAL: 'Parenteral', PERIARTICULAR: 'Periarticular', PERINEURAL: 'Perineural', RECTAL: 'Rectal', RESPIRATORY_INHALATION: 'Respiratory (inhalation)', RETROBULBAR: 'Retrobulbar', SUBCONJUNCTIVAL: 'Subconjunctival', SUBCUTANEOUS: 'Subcutaneous', SUBDERMAL: 'Subdermal', SUBLINGUAL: 'Sublingual', TOPICAL: 'Topical', TRANSDERMAL: 'Transdermal', TRANSMAMMARY: 'Transmammary', TRANSPLACENTAL: 'Transplacental', UNKNOWN: 'Unknown', URETHRAL: 'Urethral', VAGINAL: 'Vaginal'};
export const caseFollowUpStatusMap = {OPEN: 'Open', RESPONDED: 'Responded', CLOSED: 'Closed'};




export const CASE_STATUS = Object.values(CASE_STATUS_MAP);
export const GESTATION_PERIOD_UNITS = Object.values(GESTATION_PERIOD_UNITS_MAP);
export const REPORTER_TITLES = Object.values(REPORTER_TITLES_MAP);
export const AGE_UNITS = Object.values(AGE_UNITS_MAP);
export const AGE_GROUPS = Object.values(AGE_GROUPS_MAP);
export const SEX_OPTIONS = Object.values(SEX_OPTIONS_MAP);
export const E2B_DATE_FORMATS = Object.values(E2B_DATE_FORMATS_MAP);
export const REPORTER_QUALIFICATION = Object.values(REPORTER_QUALIFICATION_MAP);
export const STUDY_TYPES = Object.values(STUDY_TYPES_MAP);
export const YES_NO_UNKNOWN = Object.values(YES_NO_UNKNOWN_MAP);
export const DRUG_CHARACTERIZATION = Object.values(DRUG_CHARACTERIZATION_MAP);
export const ACTION_TAKEN = Object.values(ACTION_TAKEN_MAP);
export const REACTION_OUTCOMES = Object.values(REACTION_OUTCOMES_MAP);
export const REPORT_TYPES = Object.values(REPORT_TYPES_MAP);
export const YES_NO = Object.values(YES_NO_MAP);
export const DURATION_UNITS = Object.values(DURATION_UNITS_MAP);
export const DRUG_ADMINISTRATION_ROUTES = Object.values(DRUG_ADMINISTRATION_ROUTES_MAP);
export const caseFollowUpStatus = Object.values(caseFollowUpStatusMap);