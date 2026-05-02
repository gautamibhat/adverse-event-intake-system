import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  createFollowUpRequest,
  getReviewerCase,
  updateReviewerReview
} from '../api/reviewerApi.js';

const REVIEW_OUTCOMES = [
  { value: '', label: 'No outcome selected' },
  { value: 'needs_follow_up', label: 'Needs follow-up' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' }
];

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '-';
}

function formatValue(value) {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  if (value === null || value === undefined || value === '') return '-';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '-';
  return String(value);
}

function getSuspectDrugs(caseDetail) {
  const drugs = Array.isArray(caseDetail?.drugs) ? caseDetail.drugs : [];
  const suspectDrugs = drugs.filter((drug) => drug?.drugcharacterization === 'Suspect');

  return suspectDrugs.length ? suspectDrugs : drugs;
}

function DetailGrid({ items }) {
  return (
    <dl className="detail-grid">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{formatValue(item.value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }) {
  return (
    <section className="card stack">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

export default function ReviewerCaseDetailPage() {
  const { id } = useParams();
  const [caseDetail, setCaseDetail] = useState(null);
  const [followUpText, setFollowUpText] = useState('');
  const [reviewForm, setReviewForm] = useState({ reviewerNotes: '', reviewOutcome: '' });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const checklist = useMemo(() => {
    const minimumChecklist = caseDetail?.minimumValidChecklist || [];

    return minimumChecklist.length ? minimumChecklist : [
      { label: 'Reporter present', complete: false },
      { label: 'Patient present', complete: false },
      { label: 'Suspect product present', complete: false },
      { label: 'Reaction/event or death detail present', complete: false }
    ];
  }, [caseDetail]);

  async function loadCase() {
    setPending(true);
    setError('');

    try {
      const data = await getReviewerCase(id);
      setCaseDetail(data);
      setReviewForm({
        reviewerNotes: data.reviewerReview?.reviewerNotes || '',
        reviewOutcome: data.reviewerReview?.reviewOutcome || ''
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load case details.');
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    loadCase();
  }, [id]);

  async function submitFollowUp(event) {
    event.preventDefault();
    const questions = followUpText
      .split('\n')
      .map((question) => question.trim())
      .filter(Boolean);

    if (!questions.length) {
      setError('At least one follow-up question is required.');
      return;
    }

    setPending(true);
    setError('');
    setNotice('');

    try {
      await createFollowUpRequest(id, { questions });
      setFollowUpText('');
      setNotice('Follow-up request created.');
      await loadCase();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create follow-up request.');
    } finally {
      setPending(false);
    }
  }

  async function submitReview(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    setNotice('');

    try {
      await updateReviewerReview(id, reviewForm);
      setNotice('Review details saved.');
      await loadCase();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save review details.');
    } finally {
      setPending(false);
    }
  }

  if (!caseDetail && pending) {
    return (
      <section className="card">
        <p>Loading case...</p>
      </section>
    );
  }

  if (!caseDetail) {
    return (
      <section className="card stack">
        <Link to="/reviewer/cases">Back to reviewer queue</Link>
        {error ? <p className="error">{error}</p> : <p>Case not found.</p>}
      </section>
    );
  }

  return (
    <div className="stack reviewer-detail-page">
      <Link to="/reviewer/cases">Back to reviewer queue</Link>

      {error ? <p className="error">{error}</p> : null}
      {notice ? <p className="success">{notice}</p> : null}

      <section className="card stack">
        <div className="section-heading">
          <div>
            <h2>{caseDetail.casenumber}</h2>
            <p className="helper">Created {formatDate(caseDetail.createdAt)} | Updated {formatDate(caseDetail.updatedAt)}</p>
          </div>
          <span className="status-pill">{caseDetail.status}</span>
        </div>
        <DetailGrid
          items={[
            { label: 'Patient summary', value: caseDetail.patientIdentifierSummary },
            { label: 'Suspect product', value: caseDetail.suspectProduct },
            { label: 'Reaction/event', value: caseDetail.reactionSummary },
            { label: 'Assigned reviewer', value: caseDetail.assignedReviewer?.name || 'Unassigned' }
          ]}
        />
      </section>

      <Section title="Completeness checklist">
        <ul className="reviewer-checklist">
          {checklist.map((item) => (
            <li key={item.label}>
              <span className={`status-pill ${item.complete ? '' : 'warning'}`}>
                {item.complete ? 'Complete' : 'Open'}
              </span>
              <span>{item.label}</span>
              {item.detail ? <small>{item.detail}</small> : null}
            </li>
          ))}
        </ul>
        <div className="badge-list">
          {(caseDetail.completenessBadges || []).map((badge) => (
            <span className="status-pill" key={badge}>{badge}</span>
          ))}
        </div>
        {caseDetail.validation?.errors?.length ? (
          <ul className="reviewer-issues">
            {caseDetail.validation.errors.map((issue) => (
              <li key={`${issue.field}-${issue.message}`}>
                <strong>{issue.field}</strong>: {issue.message}
              </li>
            ))}
          </ul>
        ) : null}
      </Section>

      <Section title="Patient">
        <DetailGrid
          items={[
            { label: 'Initials', value: caseDetail.patient?.patientinitial },
            { label: 'Age group', value: caseDetail.patient?.patientagegroup },
            { label: 'Onset age', value: [caseDetail.patient?.patientonsetage, caseDetail.patient?.patientonsetageunit].filter(Boolean).join(' ') },
            { label: 'Sex', value: caseDetail.patient?.patientsex },
            { label: 'Medical history', value: caseDetail.patient?.patientmedicalhistorytext }
          ]}
        />
      </Section>

      <Section title="Reporter / primary source">
        {caseDetail.primarysource?.length ? caseDetail.primarysource.map((source, index) => (
          <DetailGrid
            key={`${source.reporteremail || source.reporterfamilyname || 'reporter'}-${index}`}
            items={[
              { label: 'Name', value: [source.reportergivename, source.reporterfamilyname].filter(Boolean).join(' ') },
              { label: 'Organization', value: source.reporterorganization },
              { label: 'Qualification', value: source.qualification },
              { label: 'Country', value: source.reportercountry },
              { label: 'Follow-up consent', value: source.followupconsent }
            ]}
          />
        )) : <p>No reporter recorded.</p>}
      </Section>

      <Section title="Suspect product">
        {getSuspectDrugs(caseDetail).length ? getSuspectDrugs(caseDetail).map((drug, index) => (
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
        )) : <p>No suspect products recorded.</p>}
      </Section>

      <Section title="Reaction / death">
        {caseDetail.reaction?.length ? caseDetail.reaction.map((reaction, index) => (
          <DetailGrid
            key={`${reaction.primarysourcereaction}-${index}`}
            items={[
              { label: 'Reaction', value: reaction.primarysourcereaction },
              { label: 'Start date', value: reaction.reactionstartdate ? formatDate(reaction.reactionstartdate) : '' },
              { label: 'Outcome', value: reaction.reactionoutcome },
              { label: 'Duration', value: [reaction.reactionduration, reaction.reactiondurationunit].filter(Boolean).join(' ') }
            ]}
          />
        )) : <p>No reactions recorded.</p>}
        <DetailGrid
          items={[
            { label: 'Death date', value: caseDetail.patientdeath?.patientdeathdate ? formatDate(caseDetail.patientdeath.patientdeathdate) : '' },
            { label: 'Death report', value: caseDetail.patientdeath?.patientdeathreport },
            { label: 'Autopsy', value: caseDetail.patientdeath?.patientautopsyyesno }
          ]}
        />
      </Section>

      <Section title="Seriousness">
        <DetailGrid
          items={[
            { label: 'Serious', value: caseDetail.safetyreport?.serious },
            { label: 'Death', value: caseDetail.safetyreport?.seriousnessdeath },
            { label: 'Life threatening', value: caseDetail.safetyreport?.seriousnesslifethreatening },
            { label: 'Hospitalization', value: caseDetail.safetyreport?.seriousnesshospitalization },
            { label: 'Disabling', value: caseDetail.safetyreport?.seriousnessdisabling },
            { label: 'Congenital anomaly', value: caseDetail.safetyreport?.seriousnesscongenitalanomali },
            { label: 'Other serious', value: caseDetail.safetyreport?.seriousnessother }
          ]}
        />
      </Section>

      <Section title="Attachments">
        {caseDetail.attachments?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>File</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Category</th>
                </tr>
              </thead>
              <tbody>
                {caseDetail.attachments.map((attachment) => (
                  <tr key={attachment.id || attachment.fileName}>
                    <td>{attachment.fileName}</td>
                    <td>{attachment.mimeType}</td>
                    <td>{attachment.sizeBytes}</td>
                    <td>{attachment.category}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>No attachments recorded.</p>}
      </Section>

      <Section title="Consent">
        <DetailGrid
          items={[
            { label: 'Consent obtained', value: caseDetail.consent?.consentObtained },
            { label: 'Consent date', value: caseDetail.consent?.consentObtainedDate ? formatDate(caseDetail.consent.consentObtainedDate) : '' },
            { label: 'Consent withdrawn', value: caseDetail.consent?.consentWithdrawn },
            { label: 'Comments', value: caseDetail.consent?.consentComments }
          ]}
        />
      </Section>

      <Section title="Follow-up requests">
        <form className="stack" onSubmit={submitFollowUp}>
          <label className="field">
            Questions
            <textarea
              onChange={(event) => setFollowUpText(event.target.value)}
              placeholder="Enter one question per line"
              required
              rows="4"
              value={followUpText}
            />
          </label>
          <div className="actions">
            <button disabled={pending} type="submit">Create follow-up</button>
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
        ) : <p>No follow-up requests recorded.</p>}
      </Section>

      <Section title="Reviewer notes / action">
        <form className="stack" onSubmit={submitReview}>
          <label className="field">
            Review outcome
            <select
              onChange={(event) => setReviewForm((current) => ({ ...current, reviewOutcome: event.target.value }))}
              value={reviewForm.reviewOutcome}
            >
              {REVIEW_OUTCOMES.map((outcome) => (
                <option key={outcome.value} value={outcome.value}>{outcome.label}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Reviewer notes
            <textarea
              onChange={(event) => setReviewForm((current) => ({ ...current, reviewerNotes: event.target.value }))}
              rows="5"
              value={reviewForm.reviewerNotes}
            />
          </label>
          <p className="helper">
            Last reviewed {formatDate(caseDetail.reviewerReview?.reviewedAt)}
          </p>
          <div className="actions">
            <button disabled={pending} type="submit">Save review</button>
          </div>
        </form>
      </Section>

      <Section title="Audit trail">
        {caseDetail.auditTrail?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Action</th>
                  <th>Actor</th>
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
        ) : <p>No audit entries found.</p>}
      </Section>
    </div>
  );
}
