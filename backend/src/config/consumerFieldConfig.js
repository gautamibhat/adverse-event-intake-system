import * as ref from '../constants/referenceData.js';

export const BOOLEAN_YES_NO_OPTIONS = [
  { label: 'Yes', value: true },
  { label: 'No', value: false },
];

export const aeCaseFormConfig = {
  formId: 'aeCase',
  version: 1,
  enums: {
    CASE_STATUS_MAP: ref.CASE_STATUS_MAP,
    GESTATION_PERIOD_UNITS_MAP: ref.GESTATION_PERIOD_UNITS_MAP,
    REPORTER_TITLES_MAP: ref.REPORTER_TITLES_MAP,
    AGE_UNITS_MAP: ref.AGE_UNITS_MAP,
    AGE_GROUPS_MAP: ref.AGE_GROUPS_MAP,
    SEX_OPTIONS_MAP: ref.SEX_OPTIONS_MAP,
    E2B_DATE_FORMATS_MAP: ref.E2B_DATE_FORMATS_MAP,
    REPORTER_QUALIFICATION_MAP: ref.REPORTER_QUALIFICATION_MAP,
    STUDY_TYPES_MAP: ref.STUDY_TYPES_MAP,
    YES_NO_UNKNOWN_MAP: ref.YES_NO_UNKNOWN_MAP,
    DRUG_CHARACTERIZATION_MAP: ref.DRUG_CHARACTERIZATION_MAP,
    ACTION_TAKEN_MAP: ref.ACTION_TAKEN_MAP,
    REACTION_OUTCOMES_MAP: ref.REACTION_OUTCOMES_MAP,
    REPORT_TYPES_MAP: ref.REPORT_TYPES_MAP,
    YES_NO_MAP: ref.YES_NO_MAP,
    DURATION_UNITS_MAP: ref.DURATION_UNITS_MAP,
    DRUG_ADMINISTRATION_ROUTES_MAP: ref.DRUG_ADMINISTRATION_ROUTES_MAP
  },
  sections: [
    {
      id: "patient",
      label: "Patient",
      modelPath: "patient",
      schema: "PatientSchema",
      repeatable: false,
      fields: [
        {
          name: "patientinitial",
          label: "Patient initials",
          path: "patient.patientinitial",
          dataType: "string",
          component: "text"
        },
        {
          name: "patientgivename",
          label: "Patient given name",
          path: "patient.patientgivename",
          dataType: "string",
          component: "text"
        },
        {
          name: "patientfamilyname",
          label: "Patient family name",
          path: "patient.patientfamilyname",
          dataType: "string",
          component: "text"
        },
        {
          name: "patientgpmedicalrecordnumber",
          label: "GP medical record number",
          path: "patient.patientgpmedicalrecordnumber",
          dataType: "string",
          component: "text"
        },
        {
          name: "patientspecialistrecordnumber",
          label: "Specialist record number",
          path: "patient.patientspecialistrecordnumber",
          dataType: "string",
          component: "text"
        },
        {
          name: "patienthospitalrecordnumber",
          label: "Hospital record number",
          path: "patient.patienthospitalrecordnumber",
          dataType: "string",
          component: "text"
        },
        {
          name: "patientinvestigationnumber",
          label: "Investigation number",
          path: "patient.patientinvestigationnumber",
          dataType: "string",
          component: "text"
        },
        {
          name: "patientbirthdate",
          label: "Patient date of birth",
          path: "patient.patientbirthdate",
          dataType: "date",
          component: "date"
        },
        {
          name: "patientonsetage",
          label: "Age at onset of reaction/event",
          path: "patient.patientonsetage",
          dataType: "number",
          component: "number"
        },
        {
          name: "patientonsetageunit",
          label: "Age at onset unit",
          path: "patient.patientonsetageunit",
          dataType: "string",
          component: "dropdown",
          options: ref.AGE_UNITS
        },
        {
          name: "gestationperiod",
          label: "Gestation period when event observed in fetus",
          path: "patient.gestationperiod",
          dataType: "number",
          component: "number"
        },
        {
          name: "gestationperiodunit",
          label: "Gestation period unit",
          path: "patient.gestationperiodunit",
          dataType: "string",
          component: "dropdown",
          options: ref.GESTATION_PERIOD_UNITS
        },
        {
          name: "patientagegroup",
          label: "Patient age group",
          path: "patient.patientagegroup",
          dataType: "string",
          component: "dropdown",
          options: ref.AGE_GROUPS
        },
        {
          name: "patientweight",
          label: "Patient weight (kg)",
          path: "patient.patientweight",
          dataType: "number",
          component: "number"
        },
        {
          name: "patientheight",
          label: "Patient height (cm)",
          path: "patient.patientheight",
          dataType: "number",
          component: "number"
        },
        {
          name: "patientsex",
          label: "Patient sex",
          path: "patient.patientsex",
          dataType: "string",
          component: "dropdown",
          options: ref.SEX_OPTIONS
        },
        {
          name: "patientlastmenstrualdate",
          label: "Last menstrual period date",
          path: "patient.patientlastmenstrualdate",
          dataType: "date",
          component: "date"
        },
        {
          name: "patientmedicalhistorytext",
          label: "Relevant medical history/concurrent conditions - text",
          path: "patient.patientmedicalhistorytext",
          dataType: "string",
          component: "text"
        },
        {
          name: "resultstestsprocedures",
          label: "Results of tests/procedures - unstructured text",
          path: "patient.resultstestsprocedures",
          dataType: "string",
          component: "text"
        }
      ]
    },

    {
      id: "patientdeath",
      label: "Patient Death",
      modelPath: "patientdeath",
      schema: "PatientDeathSchema",
      repeatable: false,
      fields: [
        {
          name: "patientdeathdate",
          label: "Date of death",
          path: "patientdeath.patientdeathdate",
          dataType: "date",
          component: "date"
        },
        {
          name: "patientautopsyyesno",
          label: "Was autopsy done?",
          path: "patientdeath.patientautopsyyesno", 
          dataType: "boolean",
          component: "radio",
          options: BOOLEAN_YES_NO_OPTIONS
        },
        {
          name: "patientdeathreport",
          label: "Reported cause of death",
          path: "patientdeath.patientdeathreport",
          dataType: "string",
          component: "text"
        },
        {
          name: "patientdetermineautopsy",
          label: "Autopsy-determined causes(s) of death",
          path: "patientdeath.patientdetermineautopsy",
          dataType: "string",
          component: "text"
        }
      ]
    },

    {
      id: "primarysource",
      label: "Reporter / Primary Source",
      modelPath: "primarysource",
      schema: "ReporterSchema",
      repeatable: true,
      fields: [
        {
          name: "reportertitle",
          label: "Reporter title",
          path: "primarysource[].reportertitle",
          dataType: "string",
          component: "dropdown",
          options: ref.REPORTER_TITLES
        },
        {
          name: "reportergivename",
          label: "Reporter given name",
          path: "primarysource[].reportergivename",
          dataType: "string",
          component: "text"
        },
        {
          name: "reportermiddlename",
          label: "Reporter middle name",
          path: "primarysource[].reportermiddlename",
          dataType: "string",
          component: "text"
        },
        {
          name: "reporterfamilyname",
          label: "Reporter family name",
          path: "primarysource[].reporterfamilyname",
          dataType: "string",
          component: "text"
        },
        {
          name: "reporterorganization",
          label: "Reporter organization",
          path: "primarysource[].reporterorganization",
          dataType: "string",
          component: "text"
        },
        {
          name: "reporterdepartment",
          label: "Reporter department",
          path: "primarysource[].reporterdepartment",
          dataType: "string",
          component: "text"
        },
        {
          name: "reporterstreet",
          label: "Reporter street",
          path: "primarysource[].reporterstreet",
          dataType: "string",
          component: "text"
        },
        {
          name: "reportercity",
          label: "Reporter city",
          path: "primarysource[].reportercity",
          dataType: "string",
          component: "text"
        },
        {
          name: "reporterstate",
          label: "Reporter state",
          path: "primarysource[].reporterstate",
          dataType: "string",
          component: "text"
        },
        {
          name: "reporterpostcode",
          label: "Reporter postcode",
          path: "primarysource[].reporterpostcode",
          dataType: "string",
          component: "text"
        },
        {
          name: "reportercountry",
          label: "Country",
          path: "primarysource[].reportercountry",
          dataType: "string",
          component: "text"
        },
        {
          name: "qualification",
          label: "Qualification",
          path: "primarysource[].qualification",
          dataType: "string",
          component: "dropdown",
          options: ref.REPORTER_QUALIFICATION
        },
        {
          name: "literaturereference",
          label: "Literature reference(s)",
          path: "primarysource[].literaturereference",
          dataType: "string",
          component: "text"
        },
        {
          name: "studyname",
          label: "Study name",
          path: "primarysource[].studyname",
          dataType: "string",
          component: "text"
        },
        {
          name: "sponsorstudynumb",
          label: "Sponsor study number",
          path: "primarysource[].sponsorstudynumb",
          dataType: "string",
          component: "text"
        },
        {
          name: "observestudytype",
          label: "Study type in which the reactions / events were observed",
          path: "primarysource[].observestudytype",
          dataType: "string",
          component: "dropdown",
          options: ref.STUDY_TYPES
        },
        {
          name: "reporteremail",
          label: "Reporter email",
          path: "primarysource[].reporteremail",
          dataType: "string",
          component: "text"
        },
        {
          name: "reporterphone",
          label: "Reporter phone",
          path: "primarysource[].reporterphone",
          dataType: "string",
          component: "text"
        },
        {
          name: "followupconsent",
          label: "Follow-up consent",
          path: "primarysource[].followupconsent",
          dataType: "boolean",
          component: "radio",
          options: BOOLEAN_YES_NO_OPTIONS
        }
      ]
    },

    {
      id: "patientmedicalhistory",
      label: "Medical History",
      modelPath: "patientmedicalhistory",
      schema: "MedicalHistorySchema",
      repeatable: true,
      fields: [
        {
          name: "episodename",
          label: "Episode name",
          path: "patientmedicalhistory[].episodename",
          dataType: "string",
          component: "meddra-term-search",
          lookupType: "reaction"
        },
        {
          name: "medicalstartdate",
          label: "Start date",
          path: "patientmedicalhistory[].medicalstartdate",
          dataType: "date",
          component: "date"
        },
        {
          name: "medicalcontinue",
          label: "Continuing",
          path: "patientmedicalhistory[].medicalcontinue",
          dataType: "boolean",
          component: "radio",
          options: BOOLEAN_YES_NO_OPTIONS
        },
        {
          name: "medicalenddate",
          label: "End date",
          path: "patientmedicalhistory[].medicalenddate",
          dataType: "date",
          component: "date"
        },
        {
          name: "medicalcomment",
          label: "Comments",
          path: "patientmedicalhistory[].medicalcomment",
          dataType: "string",
          component: "text"
        }
      ]
    },

    {
      id: "patientpastdrugtherapy",
      label: "Past Drug Therapy",
      modelPath: "patientpastdrugtherapy",
      schema: "PastDrugTherapySchema",
      repeatable: true,
      fields: [
        {
          name: "drugname",
          label: "Past drug history - drug name",
          path: "patientpastdrugtherapy[].drugname",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugstartdate",
          label: "Start date",
          path: "patientpastdrugtherapy[].drugstartdate",
          dataType: "date",
          component: "date"
        },
        {
          name: "drugenddate",
          label: "End date",
          path: "patientpastdrugtherapy[].drugenddate",
          dataType: "date",
          component: "date",
        },
        {
          name: "drugindication",
          label: "Indication",
          path: "patientpastdrugtherapy[].drugindication",
          dataType: "string",
          component: "meddra-term-search",
          lookupType: "indication"
        },
        {
          name: "drugreaction",
          label: "Reaction",
          path: "patientpastdrugtherapy[].drugreaction",
          dataType: "string",
          component: "meddra-term-search",
          lookupType: "reaction"
        }
      ]
    },

    {
      id: "drugs",
      label: "Drug",
      modelPath: "drugs",
      schema: "DrugSchema",
      repeatable: true,
      fields: [
        {
          name: "drugcharacterization",
          label: "Characterization of drug",
          path: "drugs[].drugcharacterization",
          dataType: "string",
          component: "dropdown",
          options: ref.DRUG_CHARACTERIZATION
        },
        {
          name: "medicinalproduct",
          label: "Proprietary medicinal product name",
          path: "drugs[].medicinalproduct",
          dataType: "string",
          component: "text"
        },
        {
          name: "obtaindrugcountry",
          label: "Country where drug was obtained",
          path: "drugs[].obtaindrugcountry",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugbatchnumb",
          label: "Batch / lot number",
          path: "drugs[].drugbatchnumb",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugauthorizationnumb",
          label: "Authorization / application number",
          path: "drugs[].drugauthorizationnumb",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugauthorizationcountry",
          label: "Country of authorization/application",
          path: "drugs[].drugauthorizationcountry",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugauthorizationholder",
          label: "Name of holder/applicant",
          path: "drugs[].drugauthorizationholder",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugstructuredosagenumb",
          label: "Dose number",
          path: "drugs[].drugstructuredosagenumb",
          dataType: "number",
          component: "number"
        },
        {
          name: "drugstructuredosageunit",
          label: "Dose unit",
          path: "drugs[].drugstructuredosageunit",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugseparatedosagenumb",
          label: "Number of separate dosages",
          path: "drugs[].drugseparatedosagenumb",
          dataType: "number",
          component: "number"
        },
        {
          name: "drugintervaldosageunitnumb",
          label: "Number of units in interval",
          path: "drugs[].drugintervaldosageunitnumb",
          dataType: "number",
          component: "number"
        },
        {
          name: "drugintervaldosagedefinition",
          label: "Interval time unit",
          path: "drugs[].drugintervaldosagedefinition",
          dataType: "string",
          component: "dropdown",
          options: ref.DURATION_UNITS
        },
        {
          name: "drugcumulativedosagenumb",
          label: "Cumulative dose to first reaction - number",
          path: "drugs[].drugcumulativedosagenumb",
          dataType: "number",
          component: "number"
        },
        {
          name: "drugcumulativedosageunit",
          label: "Cumulative dose to first reaction - unit",
          path: "drugs[].drugcumulativedosageunit",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugdosagetext",
          label: "Dosage text",
          path: "drugs[].drugdosagetext",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugdosageform",
          label: "Pharmaceutical dose form",
          path: "drugs[].drugdosageform",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugadministrationroute",
          label: "Route of administration",
          path: "drugs[].drugadministrationroute",
          dataType: "string",
          component: "dropdown",
          options: ref.DRUG_ADMINISTRATION_ROUTES
        },
        {
          name: "drugparadministration",
          label: "Parent route of administration",
          path: "drugs[].drugparadministration",
          dataType: "string",
          component: "dropdown",
          options: ref.DRUG_ADMINISTRATION_ROUTES
        },
        {
          name: "reactiongestationperiod",
          label: "Gestation period at exposure",
          path: "drugs[].reactiongestationperiod",
          dataType: "number",
          component: "number"
        },
        {
          name: "reactiongestationperiodunit",
          label: "Gestation period at exposure unit",
          path: "drugs[].reactiongestationperiodunit",
          dataType: "string",
          component: "dropdown",
          options: ref.GESTATION_PERIOD_UNITS
        },
        {
          name: "drugindication",
          label: "Indication for use in the case",
          path: "drugs[].drugindication",
          dataType: "string",
          component: "meddra-term-search",
          lookupType: "indication"
        },
        {
          name: "drugstartdate",
          label: "Drug start date",
          path: "drugs[].drugstartdate",
          dataType: "date",
          component: "date"
        },
        {
          name: "drugstartperiod",
          label: "Time from drug start to reaction start",
          path: "drugs[].drugstartperiod",
          dataType: "number",
          component: "number"
        },
        {
          name: "drugstartperiodunit",
          label: "Time from drug start to reaction start - unit",
          path: "drugs[].drugstartperiodunit",
          dataType: "string",
          component: "dropdown",
          options: ref.DURATION_UNITS
        },
        {
          name: "druglastperiod",
          label: "Time from last dose to reaction start",
          path: "drugs[].druglastperiod",
          dataType: "number",
          component: "number"
        },
        {
          name: "druglastperiodunit",
          label: "Time from last dose to reaction start - unit",
          path: "drugs[].druglastperiodunit",
          dataType: "string",
          component: "dropdown",
          options: ref.DURATION_UNITS
        },
        {
          name: "drugenddate",
          label: "Last administration date",
          path: "drugs[].drugenddate",
          dataType: "date",
          component: "date"
        },
        {
          name: "drugtreatmentduration",
          label: "Duration of drug administration",
          path: "drugs[].drugtreatmentduration",
          dataType: "number",
          component: "number"
        },
        {
          name: "drugtreatmentdurationunit",
          label: "Duration of drug administration - unit",
          path: "drugs[].drugtreatmentdurationunit",
          dataType: "string",
          component: "dropdown",
          options: ref.DURATION_UNITS
        },
        {
          name: "actiondrug",
          label: "Action(s) taken with drug",
          path: "drugs[].actiondrug",
          dataType: "string",
          component: "dropdown",
          options: ref.ACTION_TAKEN
        },
        {
          name: "drugrecurreadministration",
          label: "Reaction recurred on readministration",
          path: "drugs[].drugrecurreadministration", 
          dataType: "boolean",
          component: "radio",
          options: BOOLEAN_YES_NO_OPTIONS
        },
        {
          name: "drugadditional",
          label: "Additional information on drug",
          path: "drugs[].drugadditional",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugrecuraction",
          label: "If yes, which reaction / event recurred?",
          path: "drugs[].drugrecuraction",
          dataType: "string",
          component: "text"
        }
      ]
    },

    {
      id: "drugreactionrelatedness",
      label: "Drug Reaction Relatedness",
      modelPath: "drugs[].drugreactionrelatedness",
      schema: "DrugReactionRelatednessSchema",
      repeatable: false,
      parentSection: "drugs",
      fields: [
        {
          name: "drugreactionasses",
          label: "Reaction assessed",
          path: "drugs[].drugreactionrelatedness.drugreactionasses",
          dataType: "string",
          component: "meddra-term-search",
          lookupType: "reaction"
        },
        {
          name: "drugassessmentsource",
          label: "Source of assessment",
          path: "drugs[].drugreactionrelatedness.drugassessmentsource",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugassessmentmethod",
          label: "Method of assessment",
          path: "drugs[].drugreactionrelatedness.drugassessmentmethod",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugresult",
          label: "Result",
          path: "drugs[].drugreactionrelatedness.drugresult",
          dataType: "string",
          component: "text"
        }
      ]
    },

    {
      id: "reaction",
      label: "Reaction",
      modelPath: "reaction",
      schema: "ReactionSchema",
      repeatable: true,
      fields: [
        {
          name: "primarysourcereaction",
          label: "Reaction/event as reported by primary source",
          path: "reaction[].primarysourcereaction",
          dataType: "string",
          component: "meddra-term-search",
          lookupType: "reaction"
        },
        {
          name: "reactionstartdate",
          label: "Date of start of reaction / event",
          path: "reaction[].reactionstartdate",
          dataType: "date",
          component: "date"
        },
        {
          name: "reactionenddate",
          label: "Date of end of reaction / event",
          path: "reaction[].reactionenddate",
          dataType: "date",
          component: "date"
        },
        {
          name: "reactionduration",
          label: "Duration of reaction / event",
          path: "reaction[].reactionduration",
          dataType: "number",
          component: "number"
        },
        {
          name: "reactiondurationunit",
          label: "Duration of reaction / event unit",
          path: "reaction[].reactiondurationunit",
          dataType: "string",
          component: "dropdown",
          options: ref.DURATION_UNITS
        },
        {
          name: "reactionfirsttime",
          label: "Time interval between beginning of suspect drug administration and start of reaction / event",
          path: "reaction[].reactionfirsttime",
          dataType: "number",
          component: "number"
        },
        {
          name: "reactionfirsttimeunit",
          label: "Time interval between beginning of suspect drug administration and start of reaction / event unit",
          path: "reaction[].reactionfirsttimeunit",
          dataType: "string",
          component: "dropdown",
          options: ref.DURATION_UNITS
        },
        {
          name: "reactionlasttime",
          label: "Time interval between last dose and start of reaction / event",
          path: "reaction[].reactionlasttime",
          dataType: "number",
          component: "number"
        },
        {
          name: "reactionlasttimeunit",
          label: "Time interval between last dose and start of reaction / event unit",
          path: "reaction[].reactionlasttimeunit",
          dataType: "string",
          component: "dropdown",
          options: ref.DURATION_UNITS
        },
        {
          name: "reactionoutcome",
          label: "Outcome of reaction / event",
          path: "reaction[].reactionoutcome",
          dataType: "string",
          component: "dropdown",
          options: ref.REACTION_OUTCOMES
        }
      ]
    },

    {
      id: "test",
      label: "Test",
      modelPath: "test",
      schema: "TestSchema",
      repeatable: true,
      fields: [
        {
          name: "testdate",
          label: "Date",
          path: "test[].testdate",
          dataType: "date",
          component: "date"
        },
        {
          name: "testname",
          label: "Test",
          path: "test[].testname",
          dataType: "string",
          component: "text"
        },
        {
          name: "testresult",
          label: "Result",
          path: "test[].testresult",
          dataType: "string",
          component: "text"
        },
        {
          name: "testunit",
          label: "Unit",
          path: "test[].testunit",
          dataType: "string",
          component: "text"
        },
        {
          name: "lowtestrange",
          label: "Normal low range",
          path: "test[].lowtestrange",
          dataType: "string",
          component: "text"
        },
        {
          name: "hightestrange",
          label: "Normal high range",
          path: "test[].hightestrange",
          dataType: "string",
          component: "text"
        },
        {
          name: "moreinformation",
          label: "More information available (Y/N)",
          path: "test[].moreinformation",
          dataType: "string",
          component: "text"
        }
      ]
    },

    {
      id: "summary",
      label: "Summary",
      modelPath: "summary",
      schema: "SummarySchema",
      repeatable: false,
      fields: [
        {
          name: "narrativeincludeclinical",
          label: "Case narrative including clinical course, therapeutic measures, outcome and additional relevant information",
          path: "summary.narrativeincludeclinical",
          dataType: "string",
          component: "text"
        },
        {
          name: "reportercomment",
          label: "Reporter's comments",
          path: "summary.reportercomment",
          dataType: "string",
          component: "text"
        },
        {
          name: "senderdiagnosis",
          label: "Sender's diagnosis / syndrome and / or reclassification of reaction / event",
          path: "summary.senderdiagnosis",
          dataType: "string",
          component: "text"
        },
        {
          name: "sendercomment",
          label: "Sender's comments",
          path: "summary.sendercomment",
          dataType: "string",
          component: "text"
        }
      ]
    },

    {
      id: "parent",
      label: "Parent",
      modelPath: "parent",
      schema: "ParentSchema",
      repeatable: false,
      fields: [
        {
          name: "parentidentification",
          label: "Parent identification",
          path: "parent.parentidentification",
          dataType: "string",
          component: "text"
        },
        {
          name: "parentbirthdate",
          label: "Date of birth of parent",
          path: "parent.parentbirthdate",
          dataType: "date",
          component: "date"
        },
        {
          name: "parentage",
          label: "Age of parent",
          path: "parent.parentage",
          dataType: "number",
          component: "number"
        },
        {
          name: "parentageunit",
          label: "Age of parent unit",
          path: "parent.parentageunit",
          dataType: "string",
          component: "dropdown",
          options: ref.AGE_UNITS
        },
        {
          name: "parentlastmenstrualdate",
          label: "Last menstrual period",
          path: "parent.parentlastmenstrualdate",
          dataType: "date",
          component: "date"
        },
        {
          name: "parentweight",
          label: "Weight (kg) of parent",
          path: "parent.parentweight",
          dataType: "number",
          component: "number"
        },
        {
          name: "parentheight",
          label: "Height (cm) of parent",
          path: "parent.parentheight",
          dataType: "number",
          component: "number"
        },
        {
          name: "parentsex",
          label: "Sex of parent",
          path: "parent.parentsex",
          dataType: "string",
          component: "dropdown",
          options: ref.SEX_OPTIONS
        },
        {
          name: "parentmedicalrelevanttext",
          label: "Text for relevant medical history and concurrent conditions of parent",
          path: "parent.parentmedicalrelevanttext",
          dataType: "string",
          component: "text"
        }
      ]
    },

    {
      id: "parentmedicalhistory",
      label: "Parent Medical History",
      modelPath: "parent.parentmedicalhistory",
      schema: "MedicalHistorySchema",
      repeatable: true,
      parentSection: "parent",
      fields: [
        {
          name: "episodename",
          label: "Structured information",
          path: "parent.parentmedicalhistory[].episodename",
          dataType: "string",
          component: "meddra-term-search",
          lookupType: "reaction"
        },
        {
          name: "medicalstartdate",
          label: "Start date",
          path: "parent.parentmedicalhistory[].medicalstartdate",
          dataType: "date",
          component: "date",
          // dateFormatField: "medicalstartdateformat"
        },
        {
          name: "medicalcontinue",
          label: "Continuing",
          path: "parent.parentmedicalhistory[].medicalcontinue", 
          dataType: "boolean",
          component: "radio",
          options: BOOLEAN_YES_NO_OPTIONS
        },
        {
          name: "medicalenddate",
          label: "End date",
          path: "parent.parentmedicalhistory[].medicalenddate",
          dataType: "date",
          component: "date",
          // dateFormatField: "medicalenddateformat"
        },
        {
          name: "medicalcomment",
          label: "Comments",
          path: "parent.parentmedicalhistory[].medicalcomment",
          dataType: "string",
          component: "text"
        }
      ]
    },
    {
      id: "parentpastdrugtherapy",
      label: "Parent Past Drug Therapy",
      modelPath: "parent.parentpastdrugtherapy",
      schema: "PastDrugTherapySchema",
      repeatable: true,
      parentSection: "parent",
      fields: [
        {
          name: "drugname",
          label: "Past drug history - drug name",
          path: "parent.parentpastdrugtherapy[].drugname",
          dataType: "string",
          component: "text"
        },
        {
          name: "drugstartdate",
          label: "Start date",
          path: "parent.parentpastdrugtherapy[].drugstartdate",
          dataType: "date",
          component: "date",
          // dateFormatField: "drugstartdateformat"
        },
        {
          name: "drugenddate",
          label: "End date",
          path: "parent.parentpastdrugtherapy[].drugenddate",
          dataType: "date",
          component: "date",
          // dateFormatField: "drugenddateformat"
        },
        {
          name: "drugindication",
          label: "Indication",
          path: "parent.parentpastdrugtherapy[].drugindication",
          dataType: "string",
          component: "meddra-term-search",
          lookupType: "indication"
        },
        {
          name: "drugreaction",
          label: "Reaction",
          path: "parent.parentpastdrugtherapy[].drugreaction",
          dataType: "string",
          component: "meddra-term-search",
          lookupType: "reaction"
        }
      ]
    }
  ],
};

export default aeCaseFormConfig;
