import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { PasswordStrength } from '../components/common/PasswordStrength';
import { useForm } from '../hooks/useForm';
import { nameRule, emailRule, passwordRule, phoneRule } from '../utils/validators';
import './Auth.css';

export const Register = () => {
  const { register } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const validationRules = {
    name: nameRule,
    email: emailRule,
    password: passwordRule,
    phone: { ...phoneRule, required: '' },
  };

  const { values, errors, touched, submitting, setSubmitting, handleChange, handleBlur, validateAll, setFieldError } = useForm(
    { name: '', email: '', password: '', phone: '', city: '', neighbourhood: '' },
    validationRules
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAll()) return;
    setSubmitting(true);

    try {
      await register(values);
      success('Registration successful! Please check your email to verify your account.');
      navigate('/login');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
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
      <Card className="auth-card auth-card-wide">
        <div className="auth-header">
          <h2>Join PetExchange</h2>
          <p className="text-muted">Create your account and start swapping pet care</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <Input label="Full Name" name="name" value={values.name} onChange={handleChange} onBlur={handleBlur}
            error={errors.name} touched={touched.name} placeholder="Ravi Sharma" required />
          <Input label="Email" name="email" type="email" value={values.email} onChange={handleChange} onBlur={handleBlur}
            error={errors.email} touched={touched.email} placeholder="your@email.com" required />
          <Input label="Password" name="password" type="password" value={values.password} onChange={handleChange}
            onBlur={handleBlur} error={errors.password} touched={touched.password} placeholder="Create a strong password" required />
          <PasswordStrength password={values.password} />
          <Input label="Phone (optional)" name="phone" value={values.phone} onChange={handleChange} onBlur={handleBlur}
            error={errors.phone} touched={touched.phone} placeholder="9876543210" helperText="Indian mobile number" />
          <Input label="City" name="city" value={values.city} onChange={handleChange} onBlur={handleBlur}
            placeholder="Mumbai" />
          <Input label="Neighbourhood" name="neighbourhood" value={values.neighbourhood} onChange={handleChange}
            onBlur={handleBlur} placeholder="Andheri West" />

          <Button type="submit" loading={submitting} className="auth-submit">Create Account</Button>
        </form>

        <div className="auth-footer-text">
          Already have an account? <Link to="/login" className="auth-link">Sign in</Link>
        </div>
      </Card>
    </div>
  );
};

export default Register;
