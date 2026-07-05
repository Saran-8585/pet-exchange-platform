import { getPasswordStrength } from '../../utils/validators';
import './PasswordStrength.css';

export const PasswordStrength = ({ password }) => {
  const strength = getPasswordStrength(password);

  if (strength.level === 0) return null;

  return (
    <div className="pw-strength">
      <div className="pw-strength-bar">
        <div
          className="pw-strength-fill"
          style={{ width: strength.width, backgroundColor: strength.color }}
        />
      </div>
      <span className="pw-strength-label" style={{ color: strength.color }}>
        {strength.label}
      </span>
    </div>
  );
};

export default PasswordStrength;
