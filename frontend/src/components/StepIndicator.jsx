export default function StepIndicator({ steps, currentStep }) {
  return (
    <ol className="steps">
      {steps.map((step, index) => (
        <li key={step} className={index === currentStep ? 'active' : ''}>
          {index + 1}. {step}
        </li>
      ))}
    </ol>
  );
}
