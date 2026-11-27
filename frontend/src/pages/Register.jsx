import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import { Alert, SubmitButton } from '../components/Feedback.jsx';
import { authService } from '../services/authService.js';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    setBusy(true);
    try {
      const { token } = await authService.register(form);
      sessionStorage.setItem('cloudvault_access_token', token);
      navigate('/account');
    } catch (requestError) {
      setError(requestError.message);
    } finally { setBusy(false); }
  }

  return <AuthLayout title="Create your account" description="Start with secure access to your CloudVault." footer={<>Already have an account? <Link to="/login">Log in</Link></>}>
    <form onSubmit={submit} noValidate>
      <Alert>{error}</Alert>
      <label>Full name<input name="name" autoComplete="name" value={form.name} onChange={update} required /></label>
      <label>Email address<input name="email" type="email" autoComplete="email" value={form.email} onChange={update} required /></label>
      <label>Password<input name="password" type="password" autoComplete="new-password" value={form.password} onChange={update} minLength="8" required /></label>
      <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={update} required /></label>
      <SubmitButton busy={busy}>Create account</SubmitButton>
    </form>
  </AuthLayout>;
}

