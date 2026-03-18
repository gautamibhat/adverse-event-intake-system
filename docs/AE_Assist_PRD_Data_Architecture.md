# AE Assist — Product Requirements Document (PRD) & MongoDB Data Architecture Proposal

Version: 1.0  
Date: March 18, 2026  
Prepared for: AE Assist project team

---

## 1) Product Summary

### Purpose
AE Assist is a consumer-facing web application that improves the quality and completeness of adverse event (AE) reports at intake time. It guides consumers/patients/caregivers through structured, plain-language reporting and generates case-ready data for safety review.

### Target Users
- **Primary submitters**: Consumers, patients, caregivers
- **Primary reviewers**: Safety reviewers / pharmacovigilance (PV) analysts
- **Administrative users**: Safety admins and system administrators

### Primary Problem Solved
Unstructured AE submissions often miss critical details (timing, dosage, product details, outcomes), leading to repeated follow-up and slower case triage. AE Assist addresses this with guided sections, timeline-oriented capture, and explainable completeness checks.

### Scope: MVP vs Later Phases

#### MVP
- Guided multi-step intake form
- Minimum valid case checks (4 required elements)
- Structured sections for reporter, patient, suspect product, event, consent
- Basic attachments support
- Reviewer intake view and follow-up request capability
- Export to structured internal format (JSON/CSV)

#### Later Phases
- Advanced duplicate detection
- Data coding support (e.g., controlled terminology assistance)
- Expanded analytics dashboards
- Localization and multilingual support
- Deeper E2B(R3)-aligned transform layer

---

## 2) Regulatory-Aligned Data Capture Requirements

### Governing baseline (postmarketing minimum valid case)
A valid case requires:
1. Identifiable patient
2. Identifiable reporter
3. Suspect product
4. Adverse event or report of death

### Field criticality tiers
- **Required**: Necessary to classify as minimum valid case or legal submission prerequisite
- **Recommended**: Strongly supports quality safety review
- **Optional**: Useful enrichment data

### Mandatory minimum-valid fields
- Reporter type
- Reporter contact (email or phone)
- Patient identifier token (initials/alias) + age/age group
- Suspect product name
- Adverse event description (or death report)
- Privacy acknowledgement + declaration

### Recommended review-quality fields
- Product dose/frequency/route
- Product start and stop dates
- Event seriousness and criteria
- Event outcome
- Concomitant medications
- Relevant medical history

### Optional enrichment fields
- Lot/batch
- Lab/test results
- Pregnancy/lactation details
- Attachment metadata and classification

---

## 3) Data Capture Grouped by Consumer Form Sections

### A. Reporter Details
**Purpose**: Capture an identifiable reporter and reliable follow-up channel.

**Fields**
- Reporter type (required)
- Relationship to patient (conditional)
- Reporter name or initials (recommended)
- Email (conditional)
- Phone (conditional)
- Country (required)
- Follow-up consent (required)

### B. Patient Details
**Purpose**: Capture identifiable patient context while minimizing unnecessary PII.

**Fields**
- Patient initials/alias token (required)
- Age value + unit OR age group (required)
- Sex at birth (required)
- Country (recommended)
- Date of birth partial (optional)

### C. Suspect Product Details
**Purpose**: Define suspected exposure.

**Fields**
- Product name (required)
- Strength (optional)
- Dose/frequency (recommended)
- Route (recommended)
- Indication (recommended)
- Start/stop dates (recommended)
- Lot/batch (optional)

### D. Adverse Event Details
**Purpose**: Capture what happened and when.

**Fields**
- Event description (required)
- Event onset date (exact or approximate) (required)
- Onset precision (required)
- Seriousness flag (recommended)
- Seriousness criteria (conditional)
- Outcome (recommended)
- Event end date (optional)
- Ongoing event flag (optional)
- Death flag/date (conditional)

### E. Concomitant Products / Other Medications
**Purpose**: Capture possible confounders.

**Fields**
- Medication name
- Dose
- Start/stop dates
- Reason for use

(all optional; repeatable)

### F. Medical History
**Purpose**: Context for interpretation.

**Fields**
- Relevant conditions
- Allergy history
- Prior similar reaction
- Pregnancy/lactation status and details (conditional)

### G. Tests / Lab Results
**Purpose**: Objective supporting evidence.

**Fields**
- Test name
- Test date
- Result value
- Unit and reference range

(optional; repeatable)

### H. Attachments
**Purpose**: Evidence upload.

**Fields**
- File
- Category/type
- Description

(optional)

### I. Consent / Privacy / Disclaimer
**Purpose**: Legal and privacy acknowledgement.

**Fields**
- Privacy acknowledgement (required)
- Truthfulness declaration (required)
- Follow-up contact preference (optional)

---

## 4) Conditional Logic and Workflow Rules

### Dynamic form logic examples
- If **Serious = Yes** → show seriousness criteria selector.
- If **Hospitalization = Yes** → ask admission/discharge dates.
- If **Death = Yes** → ask death date and brief narrative context.
- If **Pregnant/Lactating = Yes** → show gestational/lactation timing details.
- If **Ongoing event = Yes** → hide end date, require current status.
- If **Multiple suspect products** → allow additional suspect product blocks.

### Case readiness statuses
- **Incomplete**: missing one or more minimum-valid elements
- **Minimum Valid**: all 4 core elements present
- **Ready for Safety Review**: minimum valid + key chronology/exposure fields reasonably populated
- **Ready for Regulatory Mapping**: normalized core fields sufficient for future E2B(R3)-style transform

---

## 5) Information Architecture / Domain Model

### Core entities
- **Case**: top-level aggregate and workflow state
- **Reporter**: submitter identity/contact
- **Patient**: patient demographics/tokenized identifier
- **Product**: suspect or concomitant exposure
- **Event**: adverse event observations and outcomes
- **MedicalHistory**: patient background factors
- **TestResult**: diagnostic/lab evidence
- **Attachment**: uploaded source files
- **FollowUpRequest**: clarification workflow thread
- **AuditLog**: immutable action history

### Relationship summary
- A **Case** has exactly one **Reporter** and one **Patient** snapshot.
- A **Case** has one-to-many **Products**, **Events**, **Attachments**, **TestResults**, **FollowUpRequests**, and **AuditLogs**.
- **Events** may reference one or multiple suspect **Products**.

---

## 6) Suggested MongoDB Schema (Logical)

### Collection design strategy
Use a hybrid approach:
- Embed high-cohesion subdocuments within `cases`
- Keep heavy, independent, or large-volume objects in separate collections when needed

### Recommended collections

#### `cases`
- `_id` (ObjectId)
- `caseNumber` (string, unique)
- `status` (enum)
- `minValid` (boolean)
- `reviewReady` (boolean)
- `regMappingReady` (boolean)
- `submittedAt` (date)
- `createdAt`, `updatedAt`
- `reporter` (embedded object)
- `patient` (embedded object)
- `products` (array of embedded product docs)
- `events` (array of embedded event docs)
- `medicalHistory` (array)
- `testResults` (array)
- `consent` (embedded object)
- `timeline` (derived array)

#### `attachments`
- `_id`
- `caseId` (ObjectId ref)
- `fileName`, `mimeType`, `sizeBytes`
- `storageKey` / `uri`
- `category`
- `uploadedBy`, `uploadedAt`
- `checksum`

#### `followups`
- `_id`
- `caseId`
- `requestedBy`
- `questions` (array)
- `dueDate`
- `status`
- `responses` (array)
- `createdAt`, `updatedAt`

#### `auditLogs`
- `_id`
- `caseId`
- `actorType`, `actorId`
- `action`
- `changes` (JSON diff style)
- `timestamp`

### Index suggestions
- `cases.caseNumber` unique
- `cases.status`, `cases.submittedAt`
- `cases.minValid`, `cases.reviewReady`
- `cases.products.name` text/keyword index (search use-case dependent)
- `events.onsetDate` and `events.seriousFlag` (query optimization)
- `attachments.caseId`, `followups.caseId`, `auditLogs.caseId`

---

## 7) Data Normalization and Future Regulatory Mapping

### Design principle
Capture user-friendly fields verbatim, then normalize into internal canonical fields. Keep both:
- **Verbatim** (exact consumer wording)
- **Normalized** (structured internal representation)

### Example mapping view
- “Suspected medicine name” → `products[].name` → supports suspect product element
- “What happened?” → `events[].descriptionVerbatim` → supports event narrative element
- “When did it start?” → `events[].onsetDate`, `events[].onsetPrecision` → chronology element
- “Who is reporting?” → `reporter.type` + contact fields → identifiable reporter element

### Scope safety statement
This design is **regulatory-aligned and mapping-ready** but does **not** claim direct live FDA submission scope.

---

## 8) Validation Rules

### Minimum-valid-case rules
Submission can be marked minimum valid only if:
- Identifiable patient exists
- Identifiable reporter exists
- At least one suspect product exists
- At least one adverse event/death report exists

### Field-level validation
- Enums must match allowed values
- Length checks for text fields
- Email/phone format checks
- At least one reporter contact required

### Date validation
- No impossible dates
- Partial/approximate dates allowed with precision flag
- End date cannot be before onset date (unless unknown)

### Duplicate prevention (MVP)
Soft duplicate warning using fingerprint:
- patient token + age/sex + suspect product + event date window + text similarity

### Attachment validation
- Allowed file types
- Max file size and count
- Metadata capture

### Unknown/approximate handling
Allow explicit `unknown/not sure` and partial date precision to avoid forced inaccurate entry.

---

## 9) UX Recommendations

- Use **multi-step wizard** with visible progress
- Auto-save drafts and support resume
- Add review-before-submit summary with missing recommended fields prompts
- Use plain-language helper text and examples
- Minimize PII and explain why each sensitive field is requested
- Use conditional logic to avoid overwhelming users
- Mobile-first form design

---

## 10) Deliverables for Next Stage

### A) Final MVP field inventory (priority)
1. Minimum-valid fields and consent/declaration
2. Core suspect product and adverse event chronology
3. Basic reviewer workflow and follow-up
4. Attachments and audit trail

### B) JSON-friendly model scaffold (for implementation planning)
- sections[]
- fields[] with type/required/conditional metadata
- caseRules.minimumValidCase[]

### C) Build priority order
1. Domain model + validation engine
2. Consumer intake UI flow
3. Reviewer view + follow-up
4. Export and normalization layer
5. Enhancements (dedupe, analytics, terminology assist)

---

## Assumptions and Constraints
- Student-project scope prioritizes clarity, traceability, and practical completeness.
- No direct production FDA gateway submission in current scope.
- Design should remain privacy-aware and academically safe in claims.

