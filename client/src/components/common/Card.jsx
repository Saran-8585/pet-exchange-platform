import { cn } from '../../utils/helpers';
import './Card.css';

export const Card = ({ children, className, hover = false, onClick, padding = true, ...props }) => {
  return (
    <div
      className={cn('card', hover && 'card-hover', onClick && 'card-clickable', padding && 'card-padded', className)}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter') onClick(e); } : undefined}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
