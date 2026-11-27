import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import { Alert, SubmitButton } from '../components/Feedback.jsx';
import { authService } from '../services/authService.js';

export default function VerifyOtp() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(sessionStorage.getItem('cloudvault_reset_email') ?? '');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const { resetToken } = await authService.verifyOtp({ email, otp });
      sessionStorage.setItem('cloudvault_reset_token', resetToken);
      sessionStorage.setItem('cloudvault_reset_email', email.trim().toLowerCase());
      navigate('/reset-password');
    } catch (requestError) { setError(requestError.message); } finally { setBusy(false); }
  }

  return <AuthLayout title="Check your inbox" description="Enter the six-digit code we sent. It expires in five minutes." footer={<>Didn’t receive a code? <Link to="/forgot-password">Send another</Link></>}>
    <form onSubmit={submit} noValidate>
      <Alert type="success">{location.state?.notice}</Alert><Alert>{error}</Alert>
      <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
      <label>Verification code<input className="otp-input" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))} required autoFocus /></label>
      <SubmitButton busy={busy}>Verify code</SubmitButton>
    </form>
  </AuthLayout>;
}

