import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  createFollowUpRequest,
  downloadReviewerAttachment,
  getReviewerCase,
  assignCaseToMe,
  unassignCase,
  updateReviewerReview
} from '../api/reviewerApi.js';
import DetailGrid, { DetailSection as Section } from '../components/DetailGrid.jsx';
import { REVIEWER_PAGE_TEXT } from '../constants/pageText.js';
import { FALLBACK_CASE_PRIORITY_LABELS } from '../constants/statusText.js';
import { ATTACHMENT_TABLE_COLUMNS, AUDIT_LOG_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { BUTTON_LABELS, COMMON_LABELS } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';
import { formatFileSize, formatDate } from '../utils/formatters.js';

const REVIEW_OUTCOMES = [
  { value: '', label: 'No outcome selected' },
  { value: 'Needs follow-up', label: 'Needs follow-up' },
  { value: 'Valid case', label: 'Valid case' },
  { value: 'Insufficient information', label: 'Insufficient information' },
  { value: 'Ready for mapping', label: 'Ready for mapping' },
  { value: 'Duplicate suspected', label: 'Duplicate suspected' },
  { value: 'Not reportable', label: 'Not reportable' }
];

function getSuspectDrugs(caseDetail) {
  const drugs = Array.isArray(caseDetail?.drugs) ? caseDetail.drugs : [];
  const suspectDrugs = drugs.filter((drug) => drug?.drugcharacterization === 'Suspect');

  return suspectDrugs.length ? suspectDrugs : drugs;
}

function CaseSummaryCard({ caseDetail, pending, onAssignToMe, onUnassign }) {
  return (
    <section className="card stack">
      <div className="section-heading">
        <div>
          <h2>{caseDetail.casenumber}</h2>
          <p className="helper">
            {COMMON_LABELS.created} {formatDate(caseDetail.createdAt)} | {COMMON_LABELS.updated}{' '}
            {formatDate(caseDetail.updatedAt)}
          </p>
        </div>

        <div className="badge-list">
          <span className="status-pill">{caseDetail.status}</span>
          <span className="status-pill warning">
            {caseDetail.priority || FALLBACK_CASE_PRIORITY_LABELS.normal} priority
          </span>
        </div>
      </div>

      <DetailGrid
        items={[
          { label: 'Patient summary', value: caseDetail.patientIdentifierSummary },
          { label: COMMON_LABELS.suspectProduct, value: caseDetail.suspectProduct },
          { label: COMMON_LABELS.reactionEvent, value: caseDetail.reactionSummary },
          {
            label: COMMON_LABELS.assignedReviewer,
            value: caseDetail.assignedReviewer?.name || 'Unassigned'
          },
          {
            label: 'Missing minimum items',
            value: caseDetail.missingMinimumValidElements?.length
              ? caseDetail.missingMinimumValidElements.join(', ')
              : 'None'
          }
        ]}
      />

      <div className="actions">
        <button disabled={pending} onClick={onAssignToMe} type="button">
          Assign to me
        </button>

        <button
          disabled={pending || !caseDetail.assignedReviewer}
          onClick={onUnassign}
          type="button"
        >
          {BUTTON_LABELS.unassign}
        </button>
      </div>
    </section>
  );
}

export default function ReviewerCaseDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const [followUpText, setFollowUpText] = useState('');
  const [reviewForm, setReviewForm] = useState({
    reviewerNotes: '',
    reviewOutcome: ''
  });
  const [downloadingAttachmentId, setDownloadingAttachmentId] = useState('');
  const [localError, setLocalError] = useState('');
  const [notice, setNotice] = useState('');
  const {
    data: caseDetail,
    error,
    isFetching,
    isLoading
  } = useQuery({
    queryKey: queryKeys.reviewer.case(id),
    queryFn: () => getReviewerCase(id)
  });
  const errorMessage = localError ||
    error?.response?.data?.message ||
    (error ? 'Unable to load case details.' : '');

  const invalidateReviewerCaseData = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.reviewer.case(id) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.reviewer.casesRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.reviewer.dashboard() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.reviewer.followUpsRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.reviewer.readyForMappingRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.reviewer.reports() })
    ]);
  }, [id, queryClient]);

  const followUpMutation = useMutation({
    mutationFn: (payload) => createFollowUpRequest(id, payload),
    onSuccess: async () => {
      setFollowUpText('');
      setNotice('Follow-up request created.');
      await invalidateReviewerCaseData();
    },
    onError: (err) => {
      setLocalError(err.response?.data?.message || 'Unable to create follow-up request.');
    }
  });
  const reviewMutation = useMutation({
    mutationFn: (payload) => updateReviewerReview(id, payload),
    onSuccess: async () => {
      setNotice('Review details saved.');
      await invalidateReviewerCaseData();
    },
    onError: (err) => {
      setLocalError(err.response?.data?.message || 'Unable to save review details.');
    }
  });
  const assignMutation = useMutation({
    mutationFn: () => assignCaseToMe(id),
    onSuccess: async () => {
      setNotice('Case assigned to you.');
      await invalidateReviewerCaseData();
    },
    onError: (err) => {
      setLocalError(err.response?.data?.message || 'Unable to assign case.');
    }
  });
  const unassignMutation = useMutation({
    mutationFn: () => unassignCase(id),
    onSuccess: async () => {
      setNotice('Case unassigned.');
      await invalidateReviewerCaseData();
    },
    onError: (err) => {
      setLocalError(err.response?.data?.message || 'Unable to unassign case.');
    }
  });
  const pending = isFetching ||
    followUpMutation.isPending ||
    reviewMutation.isPending ||
    assignMutation.isPending ||
    unassignMutation.isPending;

  const checklist = useMemo(() => {
    const minimumChecklist = caseDetail?.minimumValidChecklist || [];

    return minimumChecklist.length
      ? minimumChecklist
      : [
        { label: 'Reporter present', complete: false },
        { label: 'Patient present', complete: false },
        { label: 'Suspect product present', complete: false },
        { label: 'Reaction/event or death detail present', complete: false }
      ];
  }, [caseDetail]);

  useEffect(() => {
    if (caseDetail) {
      setReviewForm({
        reviewerNotes: caseDetail.reviewerReview?.reviewerNotes || '',
        reviewOutcome: caseDetail.reviewerReview?.reviewOutcome || ''
      });
    }
  }, [caseDetail]);

  async function submitFollowUp(event) {
    event.preventDefault();

    const questions = followUpText
      .split('\n')
      .map((question) => question.trim())
      .filter(Boolean);

    if (!questions.length) {
      setLocalError('At least one follow-up question is required.');
      return;
    }

    setLocalError('');
    setNotice('');
    followUpMutation.mutate({ questions });
  }

  async function submitReview(event) {
    event.preventDefault();

    setLocalError('');
    setNotice('');
    reviewMutation.mutate(reviewForm);
  }

  function handleAssignToMe() {
    setLocalError('');
    setNotice('');
    assignMutation.mutate();
  }

  function handleUnassign() {
    setLocalError('');
    setNotice('');
    unassignMutation.mutate();
  }

  async function handleDownloadAttachment(attachment) {
    setDownloadingAttachmentId(attachment.id);
    setLocalError('');

    try {
      const { blob, fileName } = await downloadReviewerAttachment(
        id,
        attachment.id,
        attachment.fileName
      );

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setLocalError(err.response?.data?.message || 'Unable to download attachment.');
    } finally {
      setDownloadingAttachmentId('');
    }
  }

  if (!caseDetail && isLoading) {
    return (
      <section className="card">
        <p>{REVIEWER_PAGE_TEXT.caseDetail.loading}</p>
      </section>
    );
  }

  if (!caseDetail) {
    return (
      <section className="card stack">
        <Link to="/reviewer/cases">{REVIEWER_PAGE_TEXT.caseDetail.backToQueue}</Link>
        {errorMessage ? <p className="error">{errorMessage}</p> : <p>{REVIEWER_PAGE_TEXT.caseDetail.notFound}</p>}
      </section>
    );
  }

  return (
    <div className="stack reviewer-detail-page">
      <Link to="/reviewer/cases">{REVIEWER_PAGE_TEXT.caseDetail.backToQueue}</Link>

      {errorMessage ? <p className="error">{errorMessage}</p> : null}
      {notice ? <p className="success">{notice}</p> : null}

      <CaseSummaryCard
        caseDetail={caseDetail}
        pending={pending}
        onAssignToMe={handleAssignToMe}
        onUnassign={handleUnassign}
      />

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.completenessChecklist}>
        <div className="space-y-5">
          <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {checklist.map((item) => (
              <li
                key={item.label}
                className="flex items-start gap-4 border-b border-slate-100 px-4 py-3 last:border-b-0"
              >
                <span
                  className={`inline-flex w-24 shrink-0 items-center justify-center rounded-full px-3 py-1 text-xs font-medium ring-1 ${item.complete
                      ? 'bg-slate-50 text-slate-700 ring-slate-200'
                      : 'bg-amber-50 text-amber-700 ring-amber-200'
                    }`}
                >
                  {item.complete ? 'Complete' : 'Open'}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">
                    {item.label}
                  </p>

                  {item.detail ? (
                    <p className="mt-1 text-sm text-slate-500">
                      {item.detail}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>

          {caseDetail.completenessBadges?.length ? (
            <div className="flex flex-wrap gap-2">
              {caseDetail.completenessBadges.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center rounded-full bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
                >
                  {badge}
                </span>
              ))}
            </div>
          ) : null}

          {caseDetail.validation?.errors?.length ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="mb-2 text-sm font-semibold text-amber-900">
                Items needing attention
              </p>

              <ul className="space-y-1">
                {caseDetail.validation.errors.map((issue) => (
                  <li
                    key={`${issue.field}-${issue.message}`}
                    className="text-sm text-amber-900"
                  >
                    <span className="font-semibold">{issue.field}</span>: {issue.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Section>

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.patient}>
        <DetailGrid
          items={[
            { label: 'Initials', value: caseDetail.patient?.patientinitial },
            { label: 'Age group', value: caseDetail.patient?.patientagegroup },
            {
              label: 'Onset age',
              value: [
                caseDetail.patient?.patientonsetage,
                caseDetail.patient?.patientonsetageunit
              ]
                .filter(Boolean)
                .join(' ')
            },
            { label: 'Sex', value: caseDetail.patient?.patientsex },
            {
              label: 'Medical history',
              value: caseDetail.patient?.patientmedicalhistorytext
            }
          ]}
        />
      </Section>

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.reporter}>
        {caseDetail.primarysource?.length ? (
          caseDetail.primarysource.map((source, index) => (
            <DetailGrid
              key={`${source.reporteremail || source.reporterfamilyname || 'reporter'}-${index}`}
              items={[
                {
                  label: COMMON_LABELS.name,
                  value: [source.reportergivename, source.reporterfamilyname]
                    .filter(Boolean)
                    .join(' ')
                },
                { label: 'Organization', value: source.reporterorganization },
                { label: 'Qualification', value: source.qualification },
                { label: 'Country', value: source.reportercountry },
                { label: 'Follow-up consent', value: source.followupconsent }
              ]}
            />
          ))
        ) : (
          <p>No reporter recorded.</p>
        )}
      </Section>

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.suspectProduct}>
        {getSuspectDrugs(caseDetail).length ? (
          getSuspectDrugs(caseDetail).map((drug, index) => (
            <DetailGrid
              key={`${drug.medicinalproduct}-${index}`}
              items={[
                { label: 'Product', value: drug.medicinalproduct },
                { label: 'Characterization', value: drug.drugcharacterization },
                { label: 'Dosage', value: drug.drugdosagetext },
                { label: 'Route', value: drug.drugadministrationroute },
                { label: 'Indication', value: drug.drugindication }
              ]}
            />
          ))
        ) : (
          <p>No suspect products recorded.</p>
        )}
      </Section>

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.reactionDeath}>
        {caseDetail.reaction?.length ? (
          caseDetail.reaction.map((reaction, index) => (
            <DetailGrid
              key={`${reaction.primarysourcereaction}-${index}`}
              items={[
                { label: 'Reaction', value: reaction.primarysourcereaction },
                {
                  label: 'Start date',
                  value: reaction.reactionstartdate
                    ? formatDate(reaction.reactionstartdate)
                    : ''
                },
                { label: 'Outcome', value: reaction.reactionoutcome },
                {
                  label: 'Duration',
                  value: [reaction.reactionduration, reaction.reactiondurationunit]
                    .filter(Boolean)
                    .join(' ')
                }
              ]}
            />
          ))
        ) : (
          <p>No reactions recorded.</p>
        )}

        <DetailGrid
          items={[
            {
              label: 'Death date',
              value: caseDetail.patientdeath?.patientdeathdate
                ? formatDate(caseDetail.patientdeath.patientdeathdate)
                : ''
            },
            {
              label: 'Death report',
              value: caseDetail.patientdeath?.patientdeathreport
            },
            { label: 'Autopsy', value: caseDetail.patientdeath?.patientautopsyyesno }
          ]}
        />
      </Section>

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.seriousness}>
        <DetailGrid
          items={[
            { label: 'Serious', value: caseDetail.safetyreport?.serious },
            { label: 'Death', value: caseDetail.safetyreport?.seriousnessdeath },
            {
              label: 'Life threatening',
              value: caseDetail.safetyreport?.seriousnesslifethreatening
            },
            {
              label: 'Hospitalization',
              value: caseDetail.safetyreport?.seriousnesshospitalization
            },
            { label: 'Disabling', value: caseDetail.safetyreport?.seriousnessdisabling },
            {
              label: 'Congenital anomaly',
              value: caseDetail.safetyreport?.seriousnesscongenitalanomali
            },
            { label: 'Other serious', value: caseDetail.safetyreport?.seriousnessother }
          ]}
        />
      </Section>

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.attachments}>
        {caseDetail.attachments?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{ATTACHMENT_TABLE_COLUMNS.file}</th>
                  <th>{ATTACHMENT_TABLE_COLUMNS.type}</th>
                  <th>{ATTACHMENT_TABLE_COLUMNS.size}</th>
                  <th>{ATTACHMENT_TABLE_COLUMNS.category}</th>
                  <th>{COMMON_LABELS.description}</th>
                  <th>{COMMON_LABELS.uploaded}</th>
                  <th>{COMMON_LABELS.download}</th>
                </tr>
              </thead>

              <tbody>
                {caseDetail.attachments.map((attachment) => (
                  <tr key={attachment.id || attachment.fileName}>
                    <td>{attachment.fileName}</td>
                    <td>{attachment.mimeType}</td>
                    <td>{formatFileSize(attachment.sizeBytes)}</td>
                    <td>{attachment.category}</td>
                    <td>{attachment.description || '-'}</td>
                    <td>{formatDate(attachment.uploadedAt || attachment.createdAt)}</td>
                    <td>
                      <button
                        disabled={downloadingAttachmentId === attachment.id}
                        onClick={() => handleDownloadAttachment(attachment)}
                        type="button"
                      >
                        {downloadingAttachmentId === attachment.id
                          ? 'Downloading...'
                          : BUTTON_LABELS.download}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No attachments recorded.</p>
        )}
      </Section>

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.consent}>
        <DetailGrid
          items={[
            { label: 'Consent obtained', value: caseDetail.consent?.consentObtained },
            {
              label: 'Consent date',
              value: caseDetail.consent?.consentObtainedDate
                ? formatDate(caseDetail.consent.consentObtainedDate)
                : ''
            },
            { label: 'Consent withdrawn', value: caseDetail.consent?.consentWithdrawn },
            { label: 'Comments', value: caseDetail.consent?.consentComments }
          ]}
        />
      </Section>

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.followUps}>
        <form className="stack" onSubmit={submitFollowUp}>
          <label className="field">
            {COMMON_LABELS.questions}
            <textarea
              onChange={(event) => setFollowUpText(event.target.value)}
              placeholder="Enter one question per line"
              required
              rows="4"
              value={followUpText}
            />
          </label>

          <div className="actions">
            <button disabled={pending} type="submit">
              Create follow-up
            </button>
          </div>
        </form>

        {caseDetail.followUpRequests?.length ? (
          <ul className="reviewer-issues">
            {caseDetail.followUpRequests.map((request) => (
              <li key={request.id}>
                <strong>{request.status}</strong> | {formatDate(request.createdAt)}
                <br />
                {request.questions.join(' ')}
              </li>
            ))}
          </ul>
        ) : (
          <p>No follow-up requests recorded.</p>
        )}
      </Section>

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.reviewerAction}>
        <form className="stack" onSubmit={submitReview}>
          <label className="field">
            Review outcome
            <select
              onChange={(event) =>
                setReviewForm((current) => ({
                  ...current,
                  reviewOutcome: event.target.value
                }))
              }
              value={reviewForm.reviewOutcome}
            >
              {REVIEW_OUTCOMES.map((outcome) => (
                <option key={outcome.value} value={outcome.value}>
                  {outcome.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            Reviewer notes
            <textarea
              onChange={(event) =>
                setReviewForm((current) => ({
                  ...current,
                  reviewerNotes: event.target.value
                }))
              }
              rows="5"
              value={reviewForm.reviewerNotes}
            />
          </label>

          <p className="helper">
            Last reviewed {formatDate(caseDetail.reviewerReview?.reviewedAt)}
          </p>

          <div className="actions">
            <button disabled={pending} type="submit">
              Save review
            </button>
          </div>
        </form>
      </Section>

      <Section title={REVIEWER_PAGE_TEXT.caseDetail.auditTrail}>
        {caseDetail.auditTrail?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{COMMON_LABELS.when}</th>
                  <th>{AUDIT_LOG_TABLE_COLUMNS.action}</th>
                  <th>{AUDIT_LOG_TABLE_COLUMNS.actor}</th>
                </tr>
              </thead>

              <tbody>
                {caseDetail.auditTrail.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDate(entry.createdAt)}</td>
                    <td>{entry.action}</td>
                    <td>{entry.actor?.name || entry.actor?.role || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No audit entries found.</p>
        )}
      </Section>
    </div>
  );
}
