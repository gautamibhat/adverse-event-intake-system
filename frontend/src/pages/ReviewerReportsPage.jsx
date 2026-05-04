import { useQuery } from '@tanstack/react-query';
import { getReviewReports } from '../api/reviewerApi.js';
import MetricGrid from '../components/MetricGrid.jsx';
import PageCard from '../components/PageCard.jsx';
import { REVIEWER_PAGE_TEXT } from '../constants/pageText.js';
import { LOADING_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';

export default function ReviewerReportsPage() {
  const {
    data: reports,
    error,
    isLoading
  } = useQuery({
    queryKey: queryKeys.reviewer.reports(),
    queryFn: getReviewReports
  });
  const errorMessage = error?.response?.data?.message || (error ? 'Unable to load review reports.' : '');

  const cards = [
    { label: 'Cases submitted this week', value: reports?.casesSubmittedThisWeek },
    { label: 'Cases reviewed this week', value: reports?.casesReviewedThisWeek },
    { label: 'Follow-up requests created', value: reports?.followUpsCreatedThisWeek },
    { label: 'Cases ready for mapping', value: reports?.readyForMapping },
    { label: 'Incomplete cases', value: reports?.incompleteCount },
    { label: 'Minimum valid cases', value: reports?.minimumValidCount }
  ];

  return (
    <PageCard
      description={REVIEWER_PAGE_TEXT.reports.description}
      error={errorMessage}
      status={isLoading ? LOADING_TEXT.default : 'Updated'}
      title={REVIEWER_PAGE_TEXT.reports.title}
    >
      <MetricGrid
        cards={cards}
        columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      />
    </PageCard>
  );
}
