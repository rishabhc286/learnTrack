import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Field, FormError, useSubmit } from '../components/Form';

// A week on the board: [day, start %, width %, subject]
const CHALK = [
  ['Mon', [[6, 14, 'Java'], [70, 18, 'DSA']]],
  ['Tue', [[64, 22, 'Spring Boot']]],
  ['Wed', [[6, 10, 'SQL'], [72, 16, 'Java']]],
  ['Thu', [[60, 14, 'OS'], [80, 14, 'DSA']]],
  ['Fri', []],
  ['Sat', [[20, 30, 'Mini project'], [66, 16, 'React']]],
  ['Sun', [[30, 18, 'Revision']]],
];

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const { user, signIn, signUp } = useAuth();
  const { state } = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const { busy, error, fields, onSubmit } = useSubmit(() =>
    isLogin ? signIn(form.email, form.password) : signUp(form.name, form.email, form.password)
  );

  if (user) return <Navigate to={state?.from || '/'} replace />;

  return (
    <div className="auth">
      <div className="board">
        <p className="wordmark">LearnTrack</p>
        <h1>Know where your study hours went.</h1>
        <div className="chalk" aria-hidden="true">
          {CHALK.map(([day, blocks]) => (
            <div key={day}>
              <b>{day}</b>
              <span>
                {blocks.map(([left, width, name]) => <i key={left} style={{ left: `${left}%`, width: `${width}%` }}>{name}</i>)}
              </span>
            </div>
          ))}
        </div>
        <p className="credit">Mini Project II, BCSJ 0962, Team 36</p>
      </div>
      <form onSubmit={onSubmit}>
        <h2>{isLogin ? 'Sign in' : 'Create your account'}</h2>
        {!isLogin && (
          <Field label="Name" error={fields.name}>
            <input autoComplete="name" required maxLength="100" value={form.name} onChange={set('name')} />
          </Field>
        )}
        <Field label="Email" error={fields.email}>
          <input type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Password" error={fields.password} hint={isLogin ? null : 'At least 8 characters'}>
          <input
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            minLength={isLogin ? undefined : 8}
            value={form.password}
            onChange={set('password')}
          />
        </Field>
        <FormError>{error}</FormError>
        <button className="btn" disabled={busy}>{isLogin ? 'Sign in' : 'Create account'}</button>
        <p>
          {isLogin ? 'New here? ' : 'Already have an account? '}
          <Link to={isLogin ? '/register' : '/login'} state={state}>{isLogin ? 'Create an account' : 'Sign in'}</Link>
        </p>
        {import.meta.env.DEV && isLogin && (
          <p className="muted">
            Running locally?{' '}
            <button type="button" className="text-btn" onClick={() => setForm({ ...form, email: 'demo@learntrack.dev', password: 'learntrack-demo' })}>
              Fill in the demo account
            </button>
          </p>
        )}
      </form>
    </div>
  );
}
