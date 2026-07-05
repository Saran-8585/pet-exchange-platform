import { cn } from '../../utils/helpers';
import './Skeleton.css';

export const Skeleton = ({ variant = 'text', width, height, className }) => {
  return (
    <div
      className={cn('skeleton', `skeleton-${variant}`, className)}
      style={{ width, height }}
    />
  );
};

export const CardSkeleton = () => (
  <div className="skeleton-card">
    <Skeleton variant="image" />
    <div className="skeleton-card-body">
      <Skeleton variant="text" width="70%" />
      <Skeleton variant="text" width="90%" />
      <Skeleton variant="text" width="50%" />
    </div>
  </div>
);

export const ListSkeleton = ({ count = 3 }) => (
  <>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="skeleton-list-item">
        <Skeleton variant="avatar" />
        <div className="skeleton-list-body">
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="text" width="80%" />
        </div>
      </div>
    ))}
  </>
);

export default Skeleton;
