import { getReviewReports } from '../api/reviewerApi.js';
import MetricGrid from '../components/MetricGrid.jsx';
import PageCard from '../components/PageCard.jsx';
import useAsyncData from '../hooks/useAsyncData.js';

export default function ReviewerReportsPage() {
  const {
    data: reports,
    pending,
    error
  } = useAsyncData({
    load: getReviewReports,
    initialData: null,
    errorMessage: 'Unable to load review reports.'
  });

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
      description="Simple reviewer metrics for the current week and case pool."
      error={error}
      status={pending ? 'Loading' : 'Updated'}
      title="Review reports"
    >
      <MetricGrid
        cards={cards}
        columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      />
    </PageCard>
  );
}