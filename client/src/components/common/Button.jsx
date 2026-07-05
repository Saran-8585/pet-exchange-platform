import { cn } from '../../utils/helpers';
import './Button.css';

export const Button = ({
  children, variant = 'primary', size = 'md', loading = false,
  disabled = false, type = 'button', onClick, className, ...props
}) => {
  return (
    <button
      type={type}
      className={cn('btn', `btn-${variant}`, `btn-${size}`, loading && 'btn-loading', className)}
      disabled={disabled || loading}
      onClick={onClick}
      {...props}
    >
      {loading && <span className="btn-spinner" />}
      <span className={cn(loading && 'btn-text-hidden')}>{children}</span>
    </button>
  );
};

export default Button;
