import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { useForm } from '../hooks/useForm';
import { emailRule, passwordRule } from '../utils/validators';
import './Auth.css';

export const Login = () => {
  const { login } = useAuth();
  const { error: toastError, success } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirect = location.state?.from || '/';

  const { values, errors, touched, submitting, setSubmitting, handleChange, handleBlur, validateAll, setFieldError } = useForm(
    { email: '', password: '' },
    { email: emailRule, password: passwordRule }
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAll()) return;
    setSubmitting(true);

    try {
      await login(values.email, values.password);
      success('Welcome back!');
      navigate(redirect, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      toastError(msg);
      if (err.response?.data?.errors) {
        err.response.data.errors.forEach(e => setFieldError(e.field, e.message));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <div className="auth-header">
          <h2>Welcome Back</h2>
          <p className="text-muted">Sign in to continue to PetExchange</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <Input
            label="Email"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.email}
            touched={touched.email}
            placeholder="your@email.com"
            required
          />
          <Input
            label="Password"
            name="password"
            type="password"
            value={values.password}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.password}
            touched={touched.password}
            placeholder="Enter your password"
            required
          />

          <div className="auth-forgot">
            <Link to="/forgot-password" className="auth-link">Forgot password?</Link>
          </div>

          <Button type="submit" loading={submitting} className="auth-submit">Sign In</Button>
        </form>

        <div className="auth-footer-text">
          Don't have an account? <Link to="/register" className="auth-link">Sign up</Link>
        </div>

        <div className="auth-seed-hint">
          <p className="text-xs text-muted">Demo credentials:</p>
          <p className="text-xs text-muted">Admin: admin@petexchange.com / Admin@123</p>
          <p className="text-xs text-muted">Owner: ravi@petexchange.com / User@123</p>
        </div>
      </Card>
    </div>
  );
};

export default Login;
