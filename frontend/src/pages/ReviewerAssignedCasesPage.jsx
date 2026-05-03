import ReviewerCasesPage from './ReviewerCasesPage.jsx';

export default function ReviewerAssignedCasesPage() {
  return (
    <ReviewerCasesPage
      assignedOnly
      description="Cases currently assigned to your reviewer account."
      title="My assigned cases"
    />
  );
}
