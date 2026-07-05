import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authService } from '../services/auth.service';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import './Auth.css';

export const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      setMessage('No verification token provided.');
      return;
    }

    authService.verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage('Email verified successfully! You can now login.');
      })
      .catch(err => {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Verification failed. The link may have expired.');
      });
  }, [searchParams]);

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <div className="auth-header">
          <h2>Email Verification</h2>
        </div>
        {status === 'loading' && <p className="text-center text-muted">Verifying your email...</p>}
        {status === 'success' && (
          <div className="auth-status-success">
            <p>{message}</p>
            <Link to="/login"><Button className="mt-md">Go to Login</Button></Link>
          </div>
        )}
        {status === 'error' && (
          <div className="auth-status-error">
            <p>{message}</p>
            <Link to="/login"><Button variant="outline" className="mt-md">Back to Login</Button></Link>
          </div>
        )}
      </Card>
    </div>
  );
};

export default VerifyEmail;
