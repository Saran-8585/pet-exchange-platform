import { cn } from '../../utils/helpers';
import './StepIndicator.css';

export const StepIndicator = ({ steps, currentStep }) => {
  return (
    <div className="step-indicator">
      {steps.map((step, index) => (
        <div key={index} className={cn('step', index < currentStep && 'step-completed', index === currentStep && 'step-active')}>
          <div className="step-number">
            {index < currentStep ? '✓' : index + 1}
          </div>
          <span className="step-label">{step}</span>
          {index < steps.length - 1 && <div className="step-connector" />}
        </div>
      ))}
    </div>
  );
};

export default StepIndicator;
