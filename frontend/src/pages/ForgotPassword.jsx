import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import { Alert, SubmitButton } from '../components/Feedback.jsx';
import { authService } from '../services/authService.js';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(sessionStorage.getItem('cloudvault_reset_email') ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const result = await authService.forgotPassword(email);
      sessionStorage.setItem('cloudvault_reset_email', email.trim().toLowerCase());
      navigate('/verify-otp', { state: { notice: result.message } });
    } catch (requestError) { setError(requestError.message); } finally { setBusy(false); }
  }

  return <AuthLayout title="Reset your password" description="Enter your email and we’ll send a six-digit verification code." footer={<Link to="/login">Back to log in</Link>}>
    <form onSubmit={submit} noValidate>
      <Alert>{error}</Alert>
      <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required autoFocus /></label>
      <SubmitButton busy={busy}>Send verification code</SubmitButton>
    </form>
  </AuthLayout>;
}

