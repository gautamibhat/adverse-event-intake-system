import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import MultiStepIntakeForm from '../components/MultiStepIntakeForm.jsx';
import {
  getAeCaseFormConfig,
  createAndSaveDraftCase,
  retrieveDraft,
  updateDraftCase,
  uploadCaseAttachments,
  deleteCaseAttachment,
  submitCase
} from '../api/caseApi.js';
import { BUTTON_LABELS, COMMON_LABELS, LOADING_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';
import { isIntakeFieldRequired } from '../utils/formFieldRequired.js';

function getEmptyValue(field) {
  if (field.dataType === 'boolean') return null;
  return '';
}

function setValueByConfigPath(target, configPath, value) {
  const parts = configPath.split('.');
  let current = target;

  parts.forEach((rawPart, index) => {
    const isArray = rawPart.endsWith('[]');
    const part = rawPart.replace('[]', '');
    const isLast = index === parts.length - 1;

    if (isArray) {
      if (!Array.isArray(current[part])) {
        current[part] = [];
      }

      if (isLast) {
        current[part] = value;
        return;
      }

      if (!current[part][0]) {
        current[part][0] = {};
      }

      current = current[part][0];
      return;
    }

    if (isLast) {
      current[part] = value;
      return;
    }

    if (!current[part]) {
      current[part] = {};
    }

    current = current[part];
  });
}

// Aligns `field.required` with admin Form Config (`/admin/form-config`) and intake validation.
function normalizeIntakeFormConfig(config) {
  if (!config?.sections) {
    return config;
  }

  return {
    ...config,
    sections: config.sections.map((section) => ({
      ...section,
      fields: (section.fields || []).map((field) => ({
        ...field,
        required: isIntakeFieldRequired(field)
      }))
    }))
  };
}

function buildInitialValuesFromConfig(config) {
  const initialValues = {};

  config.sections.forEach((section) => {
    if (section.repeatable) {
      setValueByConfigPath(initialValues, section.modelPath, []);
      return;
    }

    section.fields.forEach((field) => {
      setValueByConfigPath(
        initialValues,
        field.path,
        getEmptyValue(field)
      );

      if (field.dateFormatField) {
        const pathParts = field.path.split('.');
        pathParts.pop();

        const dateFormatPath = [
          ...pathParts,
          field.dateFormatField
        ].join('.');

        setValueByConfigPath(initialValues, dateFormatPath, '');
      }
    });
  });

  return initialValues;
}

export default function ConsumerWizardPage() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const restoredDraft = location.state?.draft;
  const restoredDraftToken = location.state?.draftToken || '';
  const [flowMode, setFlowMode] = useState('form');
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const [caseNumber, setCaseNumber] = useState(restoredDraft?.casenumber || '');
  const [draftToken, setDraftToken] = useState(restoredDraftToken);
  const [newDraftToken, setNewDraftToken] = useState('');
  const [status, setStatus] = useState('');
  const [retrievalForm, setRetrievalForm] = useState({
    caseId: '',
    draftToken: ''
  });

  const [initialValues, setInitialValues] = useState(restoredDraft || null);

  const [localError, setLocalError] = useState('');
  const {
    data: formConfig,
    error: formConfigError,
    isLoading: formConfigLoading
  } = useQuery({
    queryKey: queryKeys.case.formConfig(),
    queryFn: getAeCaseFormConfig
  });
  const intakeFormConfig = useMemo(
    () => (formConfig ? normalizeIntakeFormConfig(formConfig) : null),
    [formConfig]
  );
  const createDraftMutation = useMutation({
    mutationFn: createAndSaveDraftCase,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.casesRoot() })
      ]);
    }
  });
  const retrieveDraftMutation = useMutation({
    mutationFn: ({ caseId, draftToken }) => retrieveDraft(caseId, draftToken)
  });
  const updateDraftMutation = useMutation({
    mutationFn: ({ caseNumber: activeCaseNumber, values, draftToken: activeDraftToken }) =>
      updateDraftCase(activeCaseNumber, values, activeDraftToken),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.casesRoot() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard() })
      ]);
    }
  });
  const uploadAttachmentsMutation = useMutation({
    mutationFn: ({ activeCaseNumber, activeDraftToken, files, metadata }) =>
      uploadCaseAttachments(activeCaseNumber, activeDraftToken, files, metadata)
  });
  const deleteAttachmentMutation = useMutation({
    mutationFn: ({ activeCaseNumber, attachmentId, activeDraftToken }) =>
      deleteCaseAttachment(activeCaseNumber, attachmentId, activeDraftToken)
  });
  const submitCaseMutation = useMutation({
    mutationFn: ({ activeCaseNumber, activeDraftToken, values }) =>
      submitCase(activeCaseNumber, activeDraftToken, values),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.casesRoot() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.reviewer.all })
      ]);
    }
  });
  const pending = formConfigLoading ||
    createDraftMutation.isPending ||
    retrieveDraftMutation.isPending ||
    updateDraftMutation.isPending ||
    uploadAttachmentsMutation.isPending ||
    deleteAttachmentMutation.isPending ||
    submitCaseMutation.isPending;
  const error = localError ||
    formConfigError?.response?.data?.message ||
    (formConfigError ? 'Unable to load form configuration.' : '');

  useEffect(() => {
    if (intakeFormConfig && !initialValues) {
      setInitialValues(buildInitialValuesFromConfig(intakeFormConfig));
    }
  }, [intakeFormConfig, initialValues]);

  useEffect(() => {
    if (restoredDraft) {
      setCaseNumber(restoredDraft.casenumber);
      setDraftToken(restoredDraftToken);
      setStatus(restoredDraft.status || '');
      setInitialValues(restoredDraft);
      setFlowMode('form');
    }
  }, [restoredDraft, restoredDraftToken]);

  const defaultCaseStatus =
    formConfig?.enums?.CASE_STATUS_MAP?.INCOMPLETE ?? 'Incomplete';

  function handleStartNewReport() {
    setFlowMode('form');
    setCaseNumber('');
    setDraftToken('');
    setNewDraftToken('');
    setStatus('');
    setLocalError('');

    if (intakeFormConfig) {
      setInitialValues(buildInitialValuesFromConfig(intakeFormConfig));
    }
  }

  async function handleRetrieveDraft(event) {
    event.preventDefault();
    setLocalError('');
    setNewDraftToken('');

    try {
      const draft = await retrieveDraftMutation.mutateAsync({
        caseId: retrievalForm.caseId.trim(),
        draftToken: retrievalForm.draftToken.trim()
      });

      setCaseNumber(draft.casenumber);
      setDraftToken(retrievalForm.draftToken.trim());
      setStatus(draft.status || defaultCaseStatus);
      setInitialValues(draft);
      setFlowMode('form');
      setDraftModalOpen(false);
    } catch (err) {
      setLocalError(err.response?.data?.message || 'Unable to retrieve draft.');
    }
  }

  async function copyText(text) {
    await navigator.clipboard?.writeText(text);
  }

  async function handleSaveDraft(values) {
    setLocalError('');

    try {
      let saved;
      let activeDraftToken = draftToken;

      if (caseNumber) {
        saved = await updateDraftMutation.mutateAsync({ caseNumber, values, draftToken });
      } else {
        const draft = await createDraftMutation.mutateAsync(values);
        saved = draft.case;
        activeDraftToken = draft.draftToken;
        setCaseNumber(saved.casenumber);
        setDraftToken(activeDraftToken);
        setNewDraftToken(activeDraftToken);
      }

      setStatus(saved.status || defaultCaseStatus);
      setFlowMode('saved');
      return {
        caseNumber: saved.casenumber,
        draftToken: activeDraftToken,
        case: saved
      };
    } catch (err) {
      setLocalError(err.response?.data?.message || 'Failed to save draft.');
      throw err;
    }
  }

  async function handleEnsureDraft(values) {
    let saved;

    if (caseNumber) {
      saved = await updateDraftMutation.mutateAsync({ caseNumber, values, draftToken });
      setStatus(saved.status || defaultCaseStatus);
      return { caseNumber, draftToken, case: saved };
    }

    const draft = await createDraftMutation.mutateAsync(values);
    saved = draft.case;
    setCaseNumber(saved.casenumber);
    setDraftToken(draft.draftToken);
    setNewDraftToken(draft.draftToken);
    setStatus(saved.status || defaultCaseStatus);

    return {
      caseNumber: saved.casenumber,
      draftToken: draft.draftToken,
      case: saved
    };
  }

  async function handleUploadAttachments(activeCaseNumber, activeDraftToken, files, metadata) {
    return uploadAttachmentsMutation.mutateAsync({
      activeCaseNumber,
      activeDraftToken,
      files,
      metadata
    });
  }

  async function handleDeleteAttachment(activeCaseNumber, activeDraftToken, attachmentId) {
    return deleteAttachmentMutation.mutateAsync({
      activeCaseNumber,
      activeDraftToken,
      attachmentId
    });
  }

  async function handleSubmit(values) {
    setLocalError('');

    try {
      let activeCaseNumber = caseNumber;
      let activeDraftToken = draftToken;

      if (!activeCaseNumber) {
        const draft = await createDraftMutation.mutateAsync(values);
        const saved = draft.case;

        activeCaseNumber = saved.casenumber;
        activeDraftToken = draft.draftToken;
        setCaseNumber(saved.casenumber);
        setDraftToken(draft.draftToken);
        setNewDraftToken(draft.draftToken);
        setStatus(saved.status || defaultCaseStatus);
      } else {
        await updateDraftMutation.mutateAsync({
          caseNumber: activeCaseNumber,
          values,
          draftToken: activeDraftToken
        });
      }

      const submitted = await submitCaseMutation.mutateAsync({
        activeCaseNumber,
        activeDraftToken,
        values
      });
      setDraftToken(activeDraftToken);
      setNewDraftToken('');
      setStatus(
        submitted.status ||
        formConfig?.enums?.CASE_STATUS_MAP?.SUBMITTED ||
        'Submitted'
      );
      setFlowMode('saved');
    } catch (err) {
      setLocalError(err.response?.data?.message || 'Failed to submit case.');
    }
  }

  const formReady = flowMode === 'form' && intakeFormConfig && initialValues;

  return (
    <div
      className={`-mx-4 flex h-full min-h-0 w-auto flex-col bg-muted/20 sm:-mx-6 lg:-mx-8 ${formReady ? 'min-h-0 overflow-hidden' : ''}`}
    >
      <div
        className={`mx-auto flex w-full max-w-none flex-col px-2 sm:px-3 lg:px-4 ${formReady ? 'min-h-0 flex-1 gap-0 overflow-hidden py-0' : 'gap-2 py-2'}`}
      >
        {draftModalOpen ? (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm">
            <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-lg">
              <form className="flex flex-col gap-4" onSubmit={handleRetrieveDraft}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight">Continue saved draft</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Enter your case ID and draft token.
                    </p>
                  </div>
                  <button
                    className="h-9 border border-border px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                    onClick={() => setDraftModalOpen(false)}
                    type="button"
                  >
                    Close
                  </button>
                </div>
                <label className="flex flex-col space-y-1.5">
                  <span className="text-sm font-medium text-foreground">{COMMON_LABELS.caseId}</span>
                  <input
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
                    onChange={(event) =>
                      setRetrievalForm((current) => ({
                        ...current,
                        caseId: event.target.value
                      }))
                    }
                    required
                    value={retrievalForm.caseId}
                  />
                </label>
                <label className="flex flex-col space-y-1.5">
                  <span className="text-sm font-medium text-foreground">Draft token</span>
                  <input
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
                    onChange={(event) =>
                      setRetrievalForm((current) => ({
                        ...current,
                        draftToken: event.target.value
                      }))
                    }
                    required
                    value={retrievalForm.draftToken}
                  />
                </label>
                <button
                  className="inline-flex h-10 w-fit items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  disabled={pending}
                  type="submit"
                >
                  {pending ? 'Retrieving...' : 'Retrieve Draft'}
                </button>
              </form>
            </section>
          </div>
        ) : null}

        {flowMode !== 'form' ? (
          <section className="space-y-2 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm sm:p-5">
            <strong className="text-sm font-semibold text-foreground">Save this case ID and draft token.</strong>
            <p className="text-sm text-muted-foreground">
              You will need both to continue this draft later. For security reasons,
              the draft token cannot be shown again.
            </p>
            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-background p-3">
                <span className="text-xs font-medium text-muted-foreground">{COMMON_LABELS.caseId}</span>
                <div className="mt-1 flex items-center gap-2">
                  <code className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap rounded bg-muted px-2 py-1 text-xs text-foreground">
                    {caseNumber}
                  </code>
                  <button
                    className="h-8 rounded-md border border-border bg-background px-3 text-xs text-primary hover:bg-muted"
                    type="button"
                    onClick={() => copyText(caseNumber)}
                  >
                    {BUTTON_LABELS.copy}
                  </button>
                </div>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <span className="text-xs font-medium text-muted-foreground">Draft token</span>
                <div className="mt-1 flex items-center gap-2">
                  <code className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap rounded bg-muted px-2 py-1 text-xs text-foreground">
                    {draftToken}
                  </code>
                  <button
                    className="h-8 rounded-md border border-border bg-background px-3 text-xs text-primary hover:bg-muted"
                    type="button"
                    onClick={() => copyText(draftToken)}
                  >
                    {BUTTON_LABELS.copy}
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {error ? (
          <p className="rounded-lg border border-border bg-muted px-4 py-3 text-sm text-foreground">
            {error}
          </p>
        ) : null}

        {flowMode !== 'form' ? null : !intakeFormConfig || !initialValues ? (
          <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <p className="text-sm text-muted-foreground">{LOADING_TEXT.form}</p>
          </section>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <MultiStepIntakeForm
              config={intakeFormConfig}
              initialValues={initialValues}
              pending={pending}
              caseStatus={status}
              caseNumber={caseNumber}
              draftToken={draftToken}
              onEnsureDraft={handleEnsureDraft}
              onUploadAttachments={handleUploadAttachments}
              onDeleteAttachment={handleDeleteAttachment}
              onSaveDraft={handleSaveDraft}
              onSubmitCase={handleSubmit}
            />
          </div>
        )}
      </div>
    </div>
  );
}
