import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/auth.service';
import { useToast } from '../hooks/useToast';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { PasswordStrength } from '../components/common/PasswordStrength';
import { useForm } from '../hooks/useForm';
import { emailRule, passwordRule, otpRule } from '../utils/validators';
import './Auth.css';

export const ForgotPassword = () => {
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');

  const emailForm = useForm({ email: '' }, { email: emailRule });
  const resetForm = useForm({ email: '', otp: '', password: '' },
    { otp: otpRule, password: passwordRule }
  );

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!emailForm.validateAll()) return;
    emailForm.setSubmitting(true);

    try {
      await authService.forgotPassword(emailForm.values.email);
      setEmail(emailForm.values.email);
      resetForm.setFieldValue('email', emailForm.values.email);
      setStep(2);
      success('OTP sent to your email if it exists in our system.');
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      emailForm.setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (!resetForm.validateAll()) return;
    resetForm.setSubmitting(true);

    try {
      await authService.resetPassword(resetForm.values);
      success('Password reset successful! Please login.');
      navigate('/login');
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      resetForm.setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <div className="auth-header">
          <h2>{step === 1 ? 'Reset Password' : 'Enter OTP & New Password'}</h2>
        </div>

        {step === 1 ? (
          <form onSubmit={handleEmailSubmit} className="auth-form">
            <Input label="Email" name="email" type="email" value={emailForm.values.email}
              onChange={emailForm.handleChange} onBlur={emailForm.handleBlur}
              error={emailForm.errors.email} touched={emailForm.touched.email}
              placeholder="your@email.com" required />
            <Button type="submit" loading={emailForm.submitting} className="auth-submit">Send OTP</Button>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit} className="auth-form">
            <Input label="OTP" name="otp" value={resetForm.values.otp}
              onChange={resetForm.handleChange} onBlur={resetForm.handleBlur}
              error={resetForm.errors.otp} touched={resetForm.touched.otp}
              placeholder="6-digit OTP" maxLength={6} required />
            <Input label="New Password" name="password" type="password" value={resetForm.values.password}
              onChange={resetForm.handleChange} onBlur={resetForm.handleBlur}
              error={resetForm.errors.password} touched={resetForm.touched.password}
              placeholder="New password" required />
            <PasswordStrength password={resetForm.values.password} />
            <Button type="submit" loading={resetForm.submitting} className="auth-submit">Reset Password</Button>
          </form>
        )}

        <div className="auth-footer-text">
          <Link to="/login" className="auth-link">Back to Login</Link>
        </div>
      </Card>
    </div>
  );
};

export default ForgotPassword;
