import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { useToast } from '../lib/toast';
import { useForm, useTitle } from '../lib/hooks';
import { Button, Field, FormError } from '../components/ui';
import { Details } from './ReportDetailPage';

const EMPTY = { currentPassword: '', newPassword: '', confirm: '' };

export default function ProfilePage() {
  const { user, isAdmin, logout, updateSession } = useAuth();
  const toast = useToast();
  const profile = useForm({ fullName: user.fullName, phone: user.phone || '' });
  const password = useForm(EMPTY);
  useTitle('Profile');

  const saveProfile = async (values) => {
    updateSession(await api('/api/users/me', { method: 'PUT', body: values }));
    toast('Profile updated');
  };
  const savePassword = async ({ currentPassword, newPassword }) => {
    updateSession(await api('/api/users/me/password', { method: 'PUT', body: { currentPassword, newPassword } }));
    password.setValues(EMPTY);
    toast('Password changed. Other devices were logged out.');
  };
  const check = (v) => (v.newPassword !== v.confirm ? { confirm: 'Passwords do not match' } : {});

  return (
    <div className="page narrow stack">
      <div className="row between"><h1>Profile</h1><Button variant="secondary" onClick={logout}>Log out</Button></div>
      <Details rows={[['Email', user.email], ['NIM', user.nim], ['Role', isAdmin ? 'Admin' : 'Student']]} />
      <form noValidate className="card pad stack" onSubmit={profile.submit(saveProfile)}>
        <h2>Your details</h2>
        <Field label="Full name" autoComplete="name" {...profile.bind('fullName')} />
        <Field label="Phone (optional)" type="tel" autoComplete="tel" {...profile.bind('phone')} />
        <FormError>{profile.message}</FormError>
        <div><Button type="submit" busy={profile.busy}>Save details</Button></div>
      </form>
      <form noValidate className="card pad stack" onSubmit={password.submit(savePassword, check)}>
        <h2>Change password</h2>
        <input type="text" autoComplete="username" value={user.email} readOnly hidden />
        <Field label="Current password" type="password" autoComplete="current-password" {...password.bind('currentPassword')} />
        <Field label="New password" type="password" autoComplete="new-password" hint="At least 8 characters, with letters and numbers" {...password.bind('newPassword')} />
        <Field label="Repeat new password" type="password" autoComplete="new-password" {...password.bind('confirm')} />
        <FormError>{password.message}</FormError>
        <div><Button type="submit" busy={password.busy}>Change password</Button></div>
      </form>
    </div>
  );
}
