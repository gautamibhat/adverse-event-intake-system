import ReviewerCasesPage from './ReviewerCasesPage.jsx';
import { REVIEWER_PAGE_TEXT } from '../constants/pageText.js';

export default function ReviewerAssignedCasesPage() {
  return (
    <ReviewerCasesPage
      assignedOnly
      description={REVIEWER_PAGE_TEXT.cases.assignedDescription}
      title={REVIEWER_PAGE_TEXT.cases.assignedTitle}
    />
  );
}
