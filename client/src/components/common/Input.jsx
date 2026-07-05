import { useState } from 'react';
import { cn } from '../../utils/helpers';
import './Input.css';

export const Input = ({
  label, name, type = 'text', value, onChange, onBlur,
  error, touched, placeholder, helperText,
  maxLength, showCharCount = false, required = false,
  disabled = false, className, ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;
  const charCount = typeof value === 'string' ? value.length : 0;

  return (
    <div className={cn('input-group', className)}>
      {label && (
        <label className="input-label" htmlFor={name}>
          {label}{required && <span className="input-required">*</span>}
        </label>
      )}
      <div className="input-wrapper">
        {type === 'textarea' ? (
          <textarea
            id={name}
            name={name}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            maxLength={maxLength}
            disabled={disabled}
            className={cn('input-field input-textarea', touched && error && 'input-error')}
            rows={4}
            {...props}
          />
        ) : (
          <input
            id={name}
            name={name}
            type={inputType}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            maxLength={maxLength}
            disabled={disabled}
            className={cn('input-field', touched && error && 'input-error')}
            {...props}
          />
        )}
        {isPassword && (
          <button
            type="button"
            className="input-toggle-pw"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex={-1}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {showCharCount && maxLength && type === 'textarea' && (
        <span className="input-charcount">{charCount}/{maxLength}</span>
      )}
      {touched && error && <span className="input-error-text">{error}</span>}
      {helperText && !error && <span className="input-helper">{helperText}</span>}
    </div>
  );
};

export default Input;
