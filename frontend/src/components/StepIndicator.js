import React from 'react';

function StepIndicator(props) {
  const { steps, currentStep, completedSteps, onSelectStep } = props;

  return (
    <nav aria-label="Lease sections" className="step-nav">
      <ol role="list" className="step-list">
        {steps.map((step) => {
          const isCurrent = step.index === currentStep;
          const isCompleted = Boolean(completedSteps[step.index]);
          let stateClass = 'step-btn';
          if (isCurrent) {
            stateClass += ' step-btn-active';
          } else if (isCompleted) {
            stateClass += ' step-btn-done';
          }

          return (
            <li key={step.id} className="step-item">
              <button
                type="button"
                className={stateClass}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => onSelectStep(step.index)}
              >
                <span className="step-num">{step.index + 1}.</span>{' '}
                <span>{step.title}</span>
                {isCompleted && !isCurrent ? (
                  <span className="visually-hidden"> (completed)</span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default StepIndicator;
