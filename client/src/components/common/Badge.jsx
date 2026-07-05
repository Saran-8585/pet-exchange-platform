import { cn } from '../../utils/helpers';
import './Badge.css';

export const Badge = ({ children, variant = 'default', size = 'sm', className }) => {
  return (
    <span className={cn('badge', `badge-${variant}`, `badge-${size}`, className)}>
      {children}
    </span>
  );
};

export const CareTypeBadge = ({ type }) => {
  const colorMap = {
    'Pet Sitting': '#4a90a4',
    'Dog Walking': '#e8733a',
    'Grooming': '#8b5cf6',
    'Feeding': '#2d9e5f',
    'Vet Visit Companion': '#3b82f6',
    'Boarding': '#ec4899',
    'Other': '#8a8a8a'
  };

  return (
    <span className="caretype-badge" style={{ backgroundColor: colorMap[type] || '#8a8a8a' }}>
      {type}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const colorMap = {
    Open: '#4a90a4',
    'In Progress': '#e8a020',
    Completed: '#2d9e5f',
    Cancelled: '#d63b3b',
    Expired: '#8a8a8a',
    Pending: '#e8a020',
    Accepted: '#2d9e5f',
    Declined: '#d63b3b',
    Withdrawn: '#8a8a8a'
  };

  return (
    <span className="status-badge" style={{ backgroundColor: colorMap[status] || '#8a8a8a' }}>
      {status}
    </span>
  );
};

export default Badge;
