import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import { Alert, SubmitButton } from '../components/Feedback.jsx';
import { authService } from '../services/authService.js';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const token = sessionStorage.getItem('cloudvault_reset_token');
  useEffect(() => { if (!token) navigate('/forgot-password', { replace: true }); }, [navigate, token]);
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault(); setError('');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    setBusy(true);
    try {
      await authService.resetPassword(form.password, token);
      sessionStorage.removeItem('cloudvault_reset_token');
      sessionStorage.removeItem('cloudvault_reset_email');
      navigate('/login', { state: { notice: 'Password reset complete. Log in with your new password.' } });
    } catch (requestError) { setError(requestError.message); } finally { setBusy(false); }
  }

  return <AuthLayout title="Choose a new password" description="Use at least eight characters and don’t reuse an old password." footer={<Link to="/login">Back to log in</Link>}>
    <form onSubmit={submit} noValidate>
      <Alert>{error}</Alert>
      <label>New password<input name="password" type="password" autoComplete="new-password" minLength="8" value={form.password} onChange={update} required autoFocus /></label>
      <label>Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={update} required /></label>
      <SubmitButton busy={busy}>Save new password</SubmitButton>
    </form>
  </AuthLayout>;
}

