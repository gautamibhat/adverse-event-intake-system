import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getStructuredCaseExport, listReadyForMapping } from '../api/reviewerApi.js';
import DataTable from '../components/DataTable.jsx';
import PageCard from '../components/PageCard.jsx';
import TablePagination from '../components/TablePagination.jsx';
import { REVIEWER_PAGE_TEXT } from '../constants/pageText.js';
import { REVIEWER_CASE_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { BUTTON_LABELS, COMMON_LABELS, EMPTY_STATE_TEXT, LOADING_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';
import { formatDate } from '../utils/formatters.js';
import { REVIEWER_CASE_PAGE_SIZE } from '../utils/reviewerUi.js';

const INITIAL_CASE_PAGE = {
  items: [],
  page: 1,
  total: 0
};

export default function ReviewerReadyMappingPage() {
  const [page, setPage] = useState(1);
  const [selectedExportCaseNumber, setSelectedExportCaseNumber] = useState('');

  const {
    data: casePage,
    error,
    isFetching
  } = useQuery({
    queryKey: queryKeys.reviewer.readyForMapping(page),
    queryFn: () => listReadyForMapping({ page, limit: REVIEWER_CASE_PAGE_SIZE }),
    placeholderData: (previousData) => previousData ?? INITIAL_CASE_PAGE
  });
  const {
    data: selectedExport,
    error: exportError
  } = useQuery({
    queryKey: queryKeys.reviewer.caseExport(selectedExportCaseNumber),
    queryFn: () => getStructuredCaseExport(selectedExportCaseNumber),
    enabled: Boolean(selectedExportCaseNumber)
  });
  const safeCasePage = casePage ?? INITIAL_CASE_PAGE;
  const errorMessage = exportError?.response?.data?.message ||
    (exportError ? 'Unable to prepare structured case JSON.' : '') ||
    error?.response?.data?.message ||
    (error ? 'Unable to load ready for mapping cases.' : '');

  function viewJson(caseNumber) {
    setSelectedExportCaseNumber(caseNumber);
  }

  const columns = [
    {
      key: 'casenumber',
      header: REVIEWER_CASE_TABLE_COLUMNS.caseId
    },
    {
      key: 'patientIdentifierSummary',
      header: REVIEWER_CASE_TABLE_COLUMNS.patient,
      render: (caseRow) => caseRow.patientIdentifierSummary || '-'
    },
    {
      key: 'suspectProduct',
      header: REVIEWER_CASE_TABLE_COLUMNS.suspectProduct,
      render: (caseRow) => caseRow.suspectProduct || '-'
    },
    {
      key: 'reactionSummary',
      header: REVIEWER_CASE_TABLE_COLUMNS.reactionEvent,
      render: (caseRow) => caseRow.reactionSummary || '-'
    },
    {
      key: 'updatedAt',
      header: REVIEWER_CASE_TABLE_COLUMNS.updated,
      render: (caseRow) => formatDate(caseRow.updatedAt)
    },
    {
      key: 'actions',
      header: COMMON_LABELS.actions,
      className: 'row-actions',
      render: (caseRow) => (
        <>
          <Link to={`/reviewer/cases/${caseRow.casenumber}`}>{BUTTON_LABELS.view}</Link>
          <button onClick={() => viewJson(caseRow.casenumber)} type="button">
            {BUTTON_LABELS.viewJson}
          </button>
        </>
      )
    }
  ];

  return (
    <div className="stack">
      <PageCard
        className="table-card"
        description={REVIEWER_PAGE_TEXT.readyForMapping.description}
        error={errorMessage}
        status={isFetching ? LOADING_TEXT.default : `${safeCasePage.total} cases`}
        title={REVIEWER_PAGE_TEXT.readyForMapping.title}
      >
        <DataTable
          columns={columns}
          emptyMessage={EMPTY_STATE_TEXT.readyForMappingCases}
          getRowKey={(caseRow) => caseRow.id}
          loadingMessage={LOADING_TEXT.readyForMappingCases}
          pending={isFetching}
          rows={safeCasePage.items}
        />

        <TablePagination
          onPageChange={setPage}
          page={safeCasePage.page || page}
          pageSize={REVIEWER_CASE_PAGE_SIZE}
          totalItems={safeCasePage.total || 0}
        />
      </PageCard>

      {selectedExport ? (
        <PageCard status="Not a submission" title={REVIEWER_PAGE_TEXT.readyForMapping.exportTitle}>
          <pre>{JSON.stringify(selectedExport, null, 2)}</pre>
        </PageCard>
      ) : null}
    </div>
  );
}
