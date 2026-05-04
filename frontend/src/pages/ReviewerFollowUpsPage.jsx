import { Link } from 'react-router-dom';
import { useState } from 'react';
import { listFollowUps } from '../api/reviewerApi.js';
import DataTable from '../components/DataTable.jsx';
import PageCard from '../components/PageCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import useAsyncData from '../hooks/useAsyncData.js';
import { formatDate } from '../utils/formatters.js';

const STATUS_OPTIONS = ['', 'Open', 'Responded', 'Closed'];

export default function ReviewerFollowUpsPage() {
  const [status, setStatus] = useState('');

  const {
    data: followUps,
    pending,
    error
  } = useAsyncData({
    load: () => listFollowUps({ status }),
    dependencies: [status],
    initialData: [],
    errorMessage: 'Unable to load follow-up requests.'
  });

  const columns = [
    {
      key: 'caseId',
      header: 'Case ID',
      render: (request) => request.case?.casenumber || '-'
    },
    {
      key: 'status',
      header: 'Status',
      render: (request) => <StatusBadge>{request.status}</StatusBadge>
    },
    {
      key: 'questions',
      header: 'Questions',
      render: (request) => request.questions?.join(' ') || '-'
    },
    {
      key: 'updatedAt',
      header: 'Updated',
      render: (request) => formatDate(request.updatedAt)
    },
    {
      key: 'openCase',
      header: 'Open case',
      render: (request) => (
        request.case?.casenumber ? (
          <Link to={`/reviewer/cases/${request.case.casenumber}`}>View</Link>
        ) : '-'
      )
    }
  ];

  return (
    <PageCard
      className="table-card"
      description="Track open, responded, and closed follow-up questions."
      error={error}
      status={pending ? 'Loading' : `${followUps.length} requests`}
      title="Follow-up requests"
    >
      <label className="field">
        Status
        <select onChange={(event) => setStatus(event.target.value)} value={status}>
          {STATUS_OPTIONS.map((option) => (
            <option key={option || 'all'} value={option}>
              {option || 'All statuses'}
            </option>
          ))}
        </select>
      </label>

      <DataTable
        columns={columns}
        emptyMessage="No follow-up requests found."
        getRowKey={(request) => request.id}
        loadingMessage="Loading follow-up requests..."
        pending={pending}
        rows={followUps}
      />
    </PageCard>
  );
}