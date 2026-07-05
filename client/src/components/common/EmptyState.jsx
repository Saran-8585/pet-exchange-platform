import { useNavigate } from 'react-router-dom';
import { cn } from '../../utils/helpers';
import { Button } from './Button';
import './EmptyState.css';

export const EmptyState = ({ title, description, actionLabel, actionLink, onAction, icon, className }) => {
  const navigate = useNavigate();

  const handleAction = () => {
    if (onAction) {
      onAction();
    } else if (actionLink) {
      navigate(actionLink);
    }
  };

  return (
    <div className={cn('empty-state', className)}>
      <div className="empty-icon">
        {icon || (
          <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
            <circle cx="40" cy="40" r="38" stroke="var(--color-border)" strokeWidth="2" fill="none" />
            <path d="M30 35h20M30 45h14" stroke="var(--color-border)" strokeWidth="2" strokeLinecap="round" />
            <circle cx="40" cy="40" r="8" stroke="var(--color-border)" strokeWidth="2" fill="none" />
          </svg>
        )}
      </div>
      <h3 className="empty-title">{title}</h3>
      {description && <p className="empty-description">{description}</p>}
      {actionLabel && (actionLink || onAction) && (
        <Button variant="primary" onClick={handleAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;
