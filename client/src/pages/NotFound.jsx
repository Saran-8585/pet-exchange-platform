import { Link } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';

export const NotFound = () => {
  return (
    <div className="page-wrapper">
      <div className="container">
        <EmptyState
          title="Page Not Found"
          description="The page you are looking for does not exist."
          actionLabel="Go Home"
          actionLink="/"
        />
      </div>
    </div>
  );
};

export default NotFound;
