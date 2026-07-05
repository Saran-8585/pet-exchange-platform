import { cn } from '../../utils/helpers';
import './Spinner.css';

export const Spinner = ({ size = 'md', className }) => {
  return <span className={cn('spinner', `spinner-${size}`, className)} />;
};

export default Spinner;
