import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import { Alert, SubmitButton } from '../components/Feedback.jsx';
import { authService } from '../services/authService.js';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setError(''); setBusy(true);
    try {
      const { token } = await authService.login(form);
      sessionStorage.setItem('cloudvault_access_token', token);
      navigate('/account');
    } catch (requestError) { setError(requestError.message); } finally { setBusy(false); }
  }

  return <AuthLayout title="Welcome back" description="Log in to continue to CloudVault." footer={<>New to CloudVault? <Link to="/register">Create an account</Link></>}>
    <form onSubmit={submit} noValidate>
      <Alert type="success">{location.state?.notice}</Alert>
      <Alert>{error}</Alert>
      <label>Email address<input name="email" type="email" autoComplete="email" value={form.email} onChange={update} required autoFocus /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" value={form.password} onChange={update} required /></label>
      <Link className="inline-link" to="/forgot-password">Forgot password?</Link>
      <SubmitButton busy={busy}>Log in</SubmitButton>
    </form>
  </AuthLayout>;
}

