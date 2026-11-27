export function Alert({ type = 'error', children }) {
  if (!children) return null;
  return <p className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</p>;
}

export function SubmitButton({ children, busy }) {
  return <button className="primary-button" disabled={busy} type="submit">{busy ? 'Please wait…' : children}</button>;
}

