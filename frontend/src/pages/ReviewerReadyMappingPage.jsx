import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getStructuredCaseExport, listReadyForMapping } from '../api/reviewerApi.js';
import DataTable from '../components/DataTable.jsx';
import PageCard from '../components/PageCard.jsx';
import TablePagination from '../components/TablePagination.jsx';
import useAsyncData from '../hooks/useAsyncData.js';
import { formatDate } from '../utils/formatters.js';
import { REVIEWER_CASE_PAGE_SIZE } from '../utils/reviewerUi.js';

const INITIAL_CASE_PAGE = {
  items: [],
  page: 1,
  total: 0
};

export default function ReviewerReadyMappingPage() {
  const [page, setPage] = useState(1);
  const [selectedExport, setSelectedExport] = useState(null);

  const {
    data: casePage,
    pending,
    error,
    setError
  } = useAsyncData({
    load: () => listReadyForMapping({ page, limit: REVIEWER_CASE_PAGE_SIZE }),
    dependencies: [page],
    initialData: INITIAL_CASE_PAGE,
    errorMessage: 'Unable to load ready for mapping cases.'
  });

  async function viewJson(caseNumber) {
    setError('');

    try {
      const data = await getStructuredCaseExport(caseNumber);
      setSelectedExport(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to prepare structured case JSON.');
    }
  }

  const columns = [
    {
      key: 'casenumber',
      header: 'Case ID'
    },
    {
      key: 'patientIdentifierSummary',
      header: 'Patient',
      render: (caseRow) => caseRow.patientIdentifierSummary || '-'
    },
    {
      key: 'suspectProduct',
      header: 'Suspect product',
      render: (caseRow) => caseRow.suspectProduct || '-'
    },
    {
      key: 'reactionSummary',
      header: 'Reaction/event',
      render: (caseRow) => caseRow.reactionSummary || '-'
    },
    {
      key: 'updatedAt',
      header: 'Updated',
      render: (caseRow) => formatDate(caseRow.updatedAt)
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'row-actions',
      render: (caseRow) => (
        <>
          <Link to={`/reviewer/cases/${caseRow.casenumber}`}>View</Link>
          <button onClick={() => viewJson(caseRow.casenumber)} type="button">
            View JSON
          </button>
        </>
      )
    }
  ];

  return (
    <div className="stack">
      <PageCard
        className="table-card"
        description="Prepare structured case data for downstream workflow."
        error={error}
        status={pending ? 'Loading' : `${casePage.total} cases`}
        title="Ready for mapping"
      >
        <DataTable
          columns={columns}
          emptyMessage="No cases are ready for mapping."
          getRowKey={(caseRow) => caseRow.id}
          loadingMessage="Loading ready for mapping cases..."
          pending={pending}
          rows={casePage.items}
        />

        <TablePagination
          onPageChange={setPage}
          page={casePage.page || page}
          pageSize={REVIEWER_CASE_PAGE_SIZE}
          totalItems={casePage.total || 0}
        />
      </PageCard>

      {selectedExport ? (
        <PageCard status="Not a submission" title="Structured case JSON">
          <pre>{JSON.stringify(selectedExport, null, 2)}</pre>
        </PageCard>
      ) : null}
    </div>
  );
}