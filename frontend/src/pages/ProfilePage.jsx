import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import useApi from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import { Field, FormError, useSubmit } from '../components/Form';

export default function ProfilePage() {
  const { user, updateProfile, signOut } = useAuth();
  const roles = useApi('/skills/roles').data || [];
  const [form, setForm] = useState({ name: user.name, targetCareerRole: user.targetCareerRole || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });

  const profile = useSubmit(async () => {
    await updateProfile(form);
    toast('Profile saved');
  });
  const password = useSubmit(async () => {
    await api.put('/users/me/password', pw);
    setPw({ currentPassword: '', newPassword: '' });
    toast('Password changed');
  });

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Profile</h1>
          <p className="lede">{user.email}</p>
        </div>
        <button className="btn quiet" onClick={signOut}>Sign out</button>
      </header>
      <div className="two-col">
        <form onSubmit={profile.onSubmit}>
          <h2>About you</h2>
          <Field label="Name" error={profile.fields.name}>
            <input required maxLength="100" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Target role">
            <select value={form.targetCareerRole} onChange={(e) => setForm({ ...form, targetCareerRole: e.target.value })}>
              <option value="">Undecided</option>
              {roles.map((r) => <option key={r.name}>{r.name}</option>)}
            </select>
          </Field>
          <FormError>{profile.error}</FormError>
          <button className="btn" disabled={profile.busy}>Save profile</button>
        </form>
        <form onSubmit={password.onSubmit}>
          <h2>Password</h2>
          <Field label="Current password" error={password.fields.currentPassword}>
            <input type="password" required autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          </Field>
          <Field label="New password" error={password.fields.newPassword} hint="At least 8 characters">
            <input type="password" required minLength="8" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </Field>
          <FormError>{password.error}</FormError>
          <button className="btn" disabled={password.busy}>Change password</button>
        </form>
      </div>
      <p className="muted credit">
        LearnTrack is Mini Project II (BCSJ 0962) by Team 36: Rishabh Chaudhary, Akshit Jaiswal, Devesh Tiwari and Palak Khandelwal.
      </p>
    </>
  );
}
