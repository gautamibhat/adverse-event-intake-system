import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { listFollowUps } from '../api/reviewerApi.js';
import DataTable from '../components/DataTable.jsx';
import PageCard from '../components/PageCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { REVIEWER_PAGE_TEXT } from '../constants/pageText.js';
import { REVIEWER_FOLLOW_UP_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { COMMON_LABELS, EMPTY_STATE_TEXT, FILTER_LABELS, LOADING_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';
import { formatDate } from '../utils/formatters.js';

const STATUS_OPTIONS = ['', 'Open', 'Responded', 'Closed'];

export default function ReviewerFollowUpsPage() {
  const [status, setStatus] = useState('');

  const {
    data: followUps,
    error,
    isFetching
  } = useQuery({
    queryKey: queryKeys.reviewer.followUps(status),
    queryFn: () => listFollowUps({ status }),
    placeholderData: (previousData) => previousData ?? []
  });
  const safeFollowUps = followUps ?? [];
  const errorMessage = error?.response?.data?.message || (error ? 'Unable to load follow-up requests.' : '');

  const columns = [
    {
      key: 'caseId',
      header: REVIEWER_FOLLOW_UP_TABLE_COLUMNS.caseId,
      render: (request) => request.case?.casenumber || '-'
    },
    {
      key: 'status',
      header: REVIEWER_FOLLOW_UP_TABLE_COLUMNS.status,
      render: (request) => <StatusBadge>{request.status}</StatusBadge>
    },
    {
      key: 'questions',
      header: REVIEWER_FOLLOW_UP_TABLE_COLUMNS.questions,
      render: (request) => request.questions?.join(' ') || '-'
    },
    {
      key: 'updatedAt',
      header: REVIEWER_FOLLOW_UP_TABLE_COLUMNS.updated,
      render: (request) => formatDate(request.updatedAt)
    },
    {
      key: 'openCase',
      header: REVIEWER_FOLLOW_UP_TABLE_COLUMNS.openCase,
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
      description={REVIEWER_PAGE_TEXT.followUps.description}
      error={errorMessage}
      status={isFetching ? LOADING_TEXT.default : `${safeFollowUps.length} requests`}
      title={REVIEWER_PAGE_TEXT.followUps.title}
    >
      <label className="field">
        {COMMON_LABELS.status}
        <select onChange={(event) => setStatus(event.target.value)} value={status}>
          {STATUS_OPTIONS.map((option) => (
            <option key={option || 'all'} value={option}>
              {option || FILTER_LABELS.allStatuses}
            </option>
          ))}
        </select>
      </label>

      <DataTable
        columns={columns}
        emptyMessage={EMPTY_STATE_TEXT.followUps}
        getRowKey={(request) => request.id}
        loadingMessage={LOADING_TEXT.followUps}
        pending={isFetching}
        rows={safeFollowUps}
      />
    </PageCard>
  );
}
