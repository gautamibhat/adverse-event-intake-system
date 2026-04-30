# AE Assist — Product Requirements Document (PRD) & MongoDB Data Architecture

Version: 1.1  
Date: April 30, 2026  
Prepared for: AE Assist project team

---

## 1) Product Summary

### Purpose
AE Assist is a consumer-facing web application for structured adverse event intake. It helps consumers, patients, and caregivers submit higher-quality reports and produces case data that can move into safety review workflows.

### Target Users
- **Primary submitters**: Consumers, patients, caregivers
- **Primary reviewers**: Safety reviewers / pharmacovigilance (PV) analysts
- **Administrative users**: Safety admins and system administrators

### Primary Problem Solved
Consumer AE reports are often incomplete or unstructured. AE Assist improves intake quality by guiding users through case sections, capturing structured exposure and reaction data, and identifying whether a case is incomplete, minimum valid, ready for safety review, or ready for regulatory mapping.

### Scope: MVP vs Later Phases

#### MVP
- Guided multi-step intake form
- Draft creation and draft updates
- Minimum-valid-case checks
- Structured sections aligned to the current `Case` schema
- Basic attachment metadata capture
- Case status progression
- Audit logging for draft creation, draft save, and submission

#### Later Phases
- Advanced duplicate detection
- Data coding support and terminology assistance
- Expanded reviewer queue and follow-up UI
- Localization and multilingual support
- Deeper E2B(R3)-aligned transform layer

---

## 2) Regulatory-Aligned Data Capture Requirements

### Governing baseline (minimum valid case)
A valid case requires:
1. Identifiable patient
2. Identifiable reporter
3. Suspect product
4. Adverse event or report of death

### Current status model
The current application stores case workflow state as:
- **Incomplete**
- **Minimum valid**
- **Ready for safety review**
- **Ready for reg mapping**
- **Submitted**

### Minimum-valid logic implemented in code
The current code evaluates minimum validity using:
- identifiable reporter in `primarysource[]`
- identifiable patient in `patient`
- at least one suspect drug in `drugs[]`
- at least one reaction in `reaction[]` or death detail in `patientdeath`

### Review-ready logic implemented in code
The current code marks a case ready for safety review when:
- the case is already minimum valid
- the first reaction has chronology data
- the first suspect drug has treatment/exposure data

### Regulatory-mapping-ready logic implemented in code
The current code marks a case ready for regulatory mapping when:
- the case is already review-ready
- `consent.consentObtained === true`

---

## 3) Consumer Form Sections Mapped to the Current Schema

The current backend form config and case schema organize intake data into the following top-level sections.

Field descriptions below are sourced from `/Users/gomo/Downloads/ich_e2b_r2_field_catalogue.csv` where an exact match exists between the schema field name and the CSV `dtd_descriptor` column. Where no clean match exists, the field is listed without a catalogue description.

### A. Safety Report
Stored at `safetyreport`

Representative fields:
- `reporttype` — Type of report
- `serious` — Serious
- `seriousnessdeath` — Seriousness criteria
- `seriousnesslifethreatening` — Seriousness criteria
- `seriousnesshospitalization` — Seriousness criteria
- `seriousnessdisabling` — Seriousness criteria
- `seriousnesscongenitalanomali` — Seriousness criteria
- `seriousnessother` — Seriousness criteria
- `fulfillexpeditecriteria` — Does this case fulfill the local criteria for an expedited report
- `casenullification` — Report nullification flag
- `nullificationreason` - Reason for nullification
- `medicallyconfirm` - Was the case medically confirmed, if not initially from health professional?
- `duplicatesource` - Source(s) of the case identifier
- `duplicatenumb` - Case identifier(s)
- `linkreportnumb` - Identification number of the report which is linked to this report

### B. Reporter / Primary Source
Stored at `primarysource[]`

Representative fields:
- `reportertitle` — Reporter identifier
- `reportergivename` — Reporter identifier
- `reportermiddlename` — Reporter identifier
- `reporterfamilyname` — Reporter identifier
- `reporterorganization` — Reporter's address
- `reporterdepartment` — Reporter's address
- `reporterstreet` — Reporter's address
- `reportercity` — Reporter's address
- `reporterstate` — Reporter's address
- `reporterpostcode`
- `reportercountry` — Country
- `qualification` — Qualification
- `literaturereference` — Literature reference(s)
- `studyname` — Study name
- `sponsorstudynumb` — Sponsor study number
- `observestudytype` — Study type in which the reactions / events were observed
- `reporteremail` - Sender's email address
- `reporterphone` - Sender's phone number
- `followupconsent` - Sender's followup consent

### C. Patient
Stored at `patient`

Representative fields:
- `patientinitial` — Patient initials
- `patientgivename` - Patient given name
- `patientfamilyname` - Patient family name
- `patientgpmedicalrecordnumber` - GP medical record number
- `patientspecialistrecordnumber` - Specialist record number
- `patienthospitalrecordnumber` - Hospital record number
- `patientinvestigationnumber` - Investigation number
- `patientbirthdateformat` — Patient date of birth - format
- `patientbirthdate` — Patient date of birth
- `patientonsetage` — Age at onset of reaction/event
- `patientonsetageunit` — Age at onset unit
- `gestationperiod` — Gestation period when event observed in fetus
- `gestationperiodunit` — Gestation period unit
- `patientagegroup` — Patient age group
- `patientweight` — Patient weight (kg)
- `patientheight` — Patient height (cm)
- `patientsex` — Patient sex
- `lastmenstrualdateformat` — Last menstrual period date - format
- `patientlastmenstrualdate` — Last menstrual period date
- `patientmedicalhistorytext` — Relevant medical history/concurrent conditions - text
- `resultstestsprocedures` — Results of tests/procedures - unstructured text

### D. Patient Medical History
Stored at `patientmedicalhistory[]`

Fields:
- `episodename`
- `medicalstartdateformat` - Start date format
- `medicalstartdate` - Start date
- `medicalcontinue` - Continuing
- `medicalenddateformat` - End date format
- `medicalenddate` - End date
- `medicalcomment` - Comments

### E. Patient Past Drug Therapy
Stored at `patientpastdrugtherapy[]`

Fields:
- `drugname`
- `drugstartdateformat` — Drug start date - format
- `drugstartdate` — Drug start date
- `drugenddateformat` — Last administration date - format
- `drugenddate` — Last administration date
- `drugindication` — Indication for use in the case
- `drugreaction` - Reaction

### F. Patient Death
Stored at `patientdeath`

Fields:
- `patientdeathdateformat` — Date of death format
- `patientdeathdate` — Date of death
- `patientdeathreport` — Reported cause of death
- `patientautopsyyesno` — Was autopsy done?
- `patientdetermineautopsy` — Autopsy-determined causes(s) of death

### G. Parent
Stored at `parent`

Representative fields:
- `parentidentification` — Parent identification
- `parentbirthdateformat` — Date of birth of parent format
- `parentbirthdate` — Date of birth of parent
- `parentage` — Age of parent
- `parentageunit` — Age of parent unit
- `parentlastmenstrualdateformat` — Last menstrual period format
- `parentlastmenstrualdate` — Last menstrual period
- `parentweight` — Weight (kg) of parent
- `parentheight` — Height (cm) of parent
- `parentsex` — Sex of parent
- `parentmedicalrelevanttext` — Text for relevant medical history and concurrent conditions (not including reaction / event) of parent
- `parentmedicalhistory[]`
- `parentpastdrugtherapy[]`

### H. Drugs
Stored at `drugs[]`

Representative fields:
- `drugcharacterization` — Characterization of drug
- `medicinalproduct` — Proprietary medicinal product name
- `drugstartdateformat` — Drug start date - format
- `drugstartdate` — Drug start date
- `drugenddateformat` — Last administration date - format
- `drugenddate` — Last administration date
- `obtaindrugcountry` — Country where drug was obtained
- `drugbatchnumb` - Identification of the country where the drug was obtained
- `drugauthorizationnumb` — Authorization / application number
- `drugauthorizationcountry` — Country of authorization/application
- `drugauthorizationholder` — Name of holder/applicant
- `drugstructuredosagenumb` — Dose number
- `drugstructuredosageunit` — Dose unit
- `drugseparatedosagenumb` — Number of separate dosages
- `drugintervaldosageunitnumb` — Number of units in interval
- `drugintervaldosagedefinition` — Interval time unit
- `drugcumulativedosagenumb` — Cumulative dose to first reaction - number
- `drugcumulativedosageunit` — Cumulative dose to first reaction - unit
- `drugdosagetext` — Dosage text
- `drugdosageform` — Pharmaceutical dose form
- `drugadministrationroute` — Route of administration
- `drugparadministration` — Parent route of administration
- `reactiongestationperiod` — Gestation period at exposure
- `reactiongestationperiodunit` — Gestation period at exposure unit
- `drugindication` — Indication for use in the case
- `drugstartperiod` — Time from drug start to reaction start
- `drugstartperiodunit` — Time from drug start to reaction start - unit
- `druglastperiod` — Time from last dose to reaction start
- `druglastperiodunit` — Time from last dose to reaction start - unit
- `drugtreatmentduration` — Duration of drug administration
- `drugtreatmentdurationunit` — Duration of drug administration - unit
- `actiondrug` — Action(s) taken with drug
- `drugrecurreadministration` — Reaction recurred on readministration
- `drugadditional` — Additional information on drug
- `drugrecuraction` — If yes, which reaction / event recurred?
- `drugreactionrelatedness` — See nested relatedness fields below

### I. Reactions
Stored at `reaction[]`

Fields:
- `primarysourcereaction` — Reaction/event as reported by primary source
- `reactionstartdateformat` — Date of start of reaction / event format
- `reactionstartdate` — Date of start of reaction / event
- `reactionenddateformat` — Date of end of reaction / event format
- `reactionenddate` — Date of end of reaction / event
- `reactionduration` — Duration of reaction / event
- `reactiondurationunit` — Duration of reaction / event unit
- `reactionfirsttime` — Time interval between beginning of suspect drug administration and start of reaction / event
- `reactionfirsttimeunit` — Time interval between beginning of suspect drug administration and start of reaction / event unit
- `reactionlasttime` — Time interval between last dose and start of reaction / event
- `reactionlasttimeunit` — Time interval between last dose and start of reaction / event unit
- `reactionoutcome`

### J. Tests
Stored at `test[]`

Fields:
- `testdateformat` — Test date - format
- `testdate` — Date
- `testname` — Test
- `testresult` — Result
- `testunit` — Unit
- `lowtestrange` — Normal low range
- `hightestrange` — Normal high range
- `moreinformation` — More information available (Y/N)

### K. Summary
Stored at `summary`

Fields:
- `narrativeincludeclinical` — Case narrative including clinical course, therapeutic measures, outcome and additional relevant information
- `reportercomment` — Reporter's comments
- `senderdiagnosis` — Sender's diagnosis / syndrome and / or reclassification of reaction / event
- `sendercomment` — Sender's comments

### L. Attachments
Stored at `attachments[]` on the case document

Fields:
- `fileName`
- `fileType`
- `mimeType`
- `storageKey`
- `description`
- `uploadedBy`
- `uploadedAt`

### M. Consent
Stored at `consent`

Fields:
- `consentObtained`
- `consentObtainedDateFormat`
- `consentObtainedDate`
- `consentWithdrawn`
- `consentWithdrawnDateFormat`
- `consentWithdrawnDate`
- `consentComments`

---

## 4) Conditional Logic and Workflow Rules

### Dynamic form logic
The current form is schema-driven from backend config, and several boolean/date/status combinations are designed for conditional handling in the UI and validation layers.

Examples:
- If `safetyreport.serious === true` → seriousness criteria fields become meaningful
- If `patientdeath.patientdeathdate` or `patientdeath.patientdeathreport` is populated → death details contribute to minimum-valid logic
- If `drugrecurreadministration === true` → `drugrecuraction` is required by validation
- If `consent.consentObtained === true` and review-ready conditions are met → case can move to `Ready for reg mapping`

### Status progression
Current logic in the service layer produces:
- **Incomplete**
- **Minimum valid**
- **Ready for safety review**
- **Ready for reg mapping**

Submission then sets:
- **Submitted**

---

## 5) Information Architecture / Domain Model

### Core entities in the current implementation
- **Case**: top-level aggregate and workflow state
- **Reporter**: embedded as `primarysource[]`
- **Patient**: embedded as `patient`
- **MedicalHistory**: embedded as `patientmedicalhistory[]` and `parent.parentmedicalhistory[]`
- **PastDrugTherapy**: embedded as `patientpastdrugtherapy[]` and `parent.parentpastdrugtherapy[]`
- **PatientDeath**: embedded as `patientdeath`
- **Parent**: embedded as `parent`
- **Drug**: embedded as `drugs[]`
- **Reaction**: embedded as `reaction[]`
- **Test**: embedded as `test[]`
- **Summary**: embedded as `summary`
- **Attachment metadata**: embedded as `attachments[]`
- **Consent**: embedded as `consent`
- **Audit trail snapshot**: embedded as `auditTrail[]`

### Related standalone collections present in the codebase
- `auditlogs`
- `attachments`
- `followuprequests`
- `reporterpiis`

These exist as separate models, but the current `Case` document also embeds its own `attachments[]` and `auditTrail[]`. The document below reflects the stored shape in `src/models/Case.js`.

---

## 6) MongoDB Data Architecture Aligned to `src/models/Case.js`

### Primary collection: `cases`

Top-level fields:
- `_id` (ObjectId)
- `uuid` (string, unique, indexed)
- `casenumber` (string, unique, indexed)
- `status` (enum, indexed)
- `safetyreport` (embedded object)
- `primarysource` (embedded array)
- `patient` (embedded object)
- `patientmedicalhistory` (embedded array)
- `patientpastdrugtherapy` (embedded array)
- `patientdeath` (embedded object)
- `parent` (embedded object)
- `reaction` (embedded array)
- `drugs` (embedded array)
- `test` (embedded array)
- `summary` (embedded object)
- `attachments` (embedded array)
- `consent` (embedded object)
- `auditTrail` (embedded array)
- `createdAt`
- `updatedAt`

### Embedded subdocument definitions

#### `safetyreport`
- `reporttype` — Type of report
- `serious` — Serious
- `seriousnessdeath` — Seriousness criteria
- `seriousnesslifethreatening` — Seriousness criteria
- `seriousnesshospitalization` — Seriousness criteria
- `seriousnessdisabling` — Seriousness criteria
- `seriousnesscongenitalanomali` — Seriousness criteria
- `seriousnessother` — Seriousness criteria
- `fulfillexpeditecriteria` — Does this case fulfill the local criteria for an expedited report
- `casenullification` — Report nullification flag
- `nullificationreason`
- `medicallyconfirm`
- `duplicatesource`
- `duplicatenumb`
- `linkreportnumb`

#### `primarysource[]`
- `reportertitle` — Reporter identifier
- `reportergivename` — Reporter identifier
- `reportermiddlename` — Reporter identifier
- `reporterfamilyname` — Reporter identifier
- `reporterorganization`
- `reporterdepartment`
- `reporterstreet`
- `reportercity`
- `reporterstate`
- `reporterpostcode`
- `reportercountry` — Country
- `qualification` — Qualification
- `literaturereference` — Literature reference(s)
- `studyname` — Study name
- `sponsorstudynumb` — Sponsor study number
- `observestudytype` — Study type in which the reactions / events were observed
- `reporteremail`
- `reporterphone`
- `followupconsent`

#### `patient`
- `patientinitial` — Patient initials
- `patientgivename`
- `patientfamilyname`
- `patientgpmedicalrecordnumber`
- `patientspecialistrecordnumber`
- `patienthospitalrecordnumber`
- `patientinvestigationnumber`
- `patientbirthdateformat` — Patient date of birth - format
- `patientbirthdate` — Patient date of birth
- `patientonsetage` — Age at onset of reaction/event
- `patientonsetageunit` — Age at onset unit
- `gestationperiod` — Gestation period when event observed in fetus
- `gestationperiodunit` — Gestation period unit
- `patientagegroup` — Patient age group
- `patientweight` — Patient weight (kg)
- `patientheight` — Patient height (cm)
- `patientsex` — Patient sex
- `lastmenstrualdateformat` — Last menstrual period date - format
- `patientlastmenstrualdate` — Last menstrual period date
- `patientmedicalhistorytext` — Relevant medical history/concurrent conditions - text
- `resultstestsprocedures` — Results of tests/procedures - unstructured text

#### `patientmedicalhistory[]`
- `episodename`
- `medicalstartdateformat`
- `medicalstartdate`
- `medicalcontinue`
- `medicalenddateformat`
- `medicalenddate`
- `medicalcomment`

#### `patientpastdrugtherapy[]`
- `drugname`
- `drugstartdateformat`
- `drugstartdate`
- `drugenddateformat`
- `drugenddate`
- `drugindication`
- `drugreaction`

#### `patientdeath`
- `patientdeathdateformat`
- `patientdeathdate`
- `patientdeathreport`
- `patientautopsyyesno`
- `patientdetermineautopsy`

#### `parent`
- `parentidentification`
- `parentbirthdateformat`
- `parentbirthdate`
- `parentage`
- `parentageunit`
- `parentlastmenstrualdateformat`
- `parentlastmenstrualdate`
- `parentweight`
- `parentheight`
- `parentsex`
- `parentmedicalrelevanttext`
- `parentmedicalhistory[]`
- `parentpastdrugtherapy[]`

#### `drugs[]`
- `drugcharacterization`
- `medicinalproduct`
- `drugstartdateformat`
- `drugstartdate`
- `drugenddateformat`
- `drugenddate`
- `obtaindrugcountry`
- `drugbatchnumb`
- `drugauthorizationnumb`
- `drugauthorizationcountry`
- `drugauthorizationholder`
- `drugstructuredosagenumb`
- `drugstructuredosageunit`
- `drugseparatedosagenumb`
- `drugintervaldosageunitnumb`
- `drugintervaldosagedefinition`
- `drugcumulativedosagenumb`
- `drugcumulativedosageunit`
- `drugdosagetext`
- `drugdosageform`
- `drugadministrationroute`
- `drugparadministration`
- `reactiongestationperiod`
- `reactiongestationperiodunit`
- `drugindication`
- `drugstartperiod`
- `drugstartperiodunit`
- `druglastperiod`
- `druglastperiodunit`
- `drugtreatmentduration`
- `drugtreatmentdurationunit`
- `actiondrug`
- `drugrecurreadministration`
- `drugadditional`
- `drugrecuraction`
- `drugreactionrelatedness`

#### `reaction[]`
- `primarysourcereaction`
- `reactionstartdateformat`
- `reactionstartdate`
- `reactionenddateformat`
- `reactionenddate`
- `reactionduration`
- `reactiondurationunit`
- `reactionfirsttime`
- `reactionfirsttimeunit`
- `reactionlasttime`
- `reactionlasttimeunit`
- `reactionoutcome`

#### `test[]`
- `testdateformat`
- `testdate`
- `testname`
- `testresult`
- `testunit`
- `lowtestrange`
- `hightestrange`
- `moreinformation`

#### `summary`
- `narrativeincludeclinical`
- `reportercomment`
- `senderdiagnosis`
- `sendercomment`

#### `attachments[]`
- `fileName`
- `fileType`
- `mimeType`
- `storageKey`
- `description`
- `uploadedBy`
- `uploadedAt`

#### `consent`
- `consentObtained`
- `consentObtainedDateFormat`
- `consentObtainedDate`
- `consentWithdrawn`
- `consentWithdrawnDateFormat`
- `consentWithdrawnDate`
- `consentComments`

#### `auditTrail[]`
- `action`
- `path`
- `oldValue`
- `newValue`
- `reason`
- `changedBy`
- `changedAt`

### Additional collections currently defined

#### `auditlogs`
- `caseId`
- `actorRole`
- `action`
- `metadata`
- timestamps

#### `attachments`
- `caseId`
- `fileName`
- `mimeType`
- `sizeBytes`
- `storageUri`
- `category`
- timestamps

#### `followuprequests`
- `caseId`
- `requestedByRole`
- `questions`
- `status`
- `responseText`
- timestamps

#### `reporterpiis`
- `caseId`
- `fullName`
- `email`
- `phone`
- `address`
- timestamps

### Indexes currently present in code
- `cases.uuid` unique
- `cases.casenumber` unique
- `cases.status`
- `auditlogs.caseId`
- `attachments.caseId`
- `followuprequests.caseId`
- `reporterpiis.caseId`

---

## 7) Data Normalization and Mapping Notes

### Canonical values
The current implementation centralizes enums in `backend/src/constants/referenceData.js` using:
- `*_MAP` objects for named canonical values
- `Object.values(*_MAP)` arrays for schema enums and UI options

Examples:
- `CASE_STATUS_MAP`
- `DRUG_CHARACTERIZATION_MAP`
- `REPORT_TYPES_MAP`
- `REACTION_OUTCOMES_MAP`

### Mapping-ready design
The current schema stores:
- verbatim consumer-entered text fields
- structured dates and enumerated values
- workflow status derived from validation logic

This makes the design mapping-ready for later transform layers without claiming direct regulatory gateway submission capability.

---

## 8) Validation Rules Reflected in the Current Services

### Minimum-valid-case rules
The current service layer considers a case minimum valid only if:
- `primarysource[]` contains an identifiable reporter
- `patient` contains an identifiable patient
- `drugs[]` contains at least one suspect drug with `medicinalproduct`
- `reaction[]` or `patientdeath` contains event/death information

### Additional rule currently enforced
- If `drugrecurreadministration === true`, then `drugrecuraction` is required

### Current validation architecture
- Schema-level validation in Mongoose
- Service-level status evaluation in `caseStatusService.js`
- Service-level submission validation in `caseValidationService.js`

### Current limitations
- The legacy `backend/src/validators/caseValidators.js` file is not the active validation path
- Some standalone models exist ahead of their full workflow implementation

---

## 9) UX / Implementation Notes

- The intake form is backend-config-driven through `aeCaseFormConfig`
- Enum maps are now exposed to the frontend in config under `enums`
- Repeatable sections are modeled as arrays in the `Case` document
- Drafts are created only when save or submit is triggered
- Case status is displayed to the consumer and used to disable actions after submission

---

## 10) Deliverables for Next Stage

### A) Schema-aligned implementation priorities
1. Tighten save sanitization and null/empty handling for optional fields
2. Complete reviewer and follow-up workflows around existing models
3. Decide whether attachments and audit history should remain embedded, standalone, or both
4. Add export/normalization layer for downstream mapping

### B) Documentation / architecture follow-up
1. Keep this document aligned with `backend/src/models/Case.js`
2. Add a separate API contract document for request/response payloads
3. Add a validation-rules document tied to service logic

### C) Build priority order
1. Stable case schema + validation consistency
2. Consumer intake UX hardening
3. Reviewer workflow completion
4. Mapping/export support
5. Enhancements such as dedupe, analytics, and coding support

---

## Assumptions and Constraints
- Student-project scope prioritizes clarity, traceability, and practical completeness.
- No direct production FDA gateway submission in current scope.
- This document reflects the schema currently implemented in `backend/src/models/Case.js`, not a future-state target model.
