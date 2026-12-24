import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { publicApi } from '../lib/api';
import { useForm, useTitle } from '../lib/hooks';
import { Button, Field, FormError } from '../components/ui';
import { Logo } from '../components/Layout';

function AuthLayout({ title, children }) {
  useTitle(title);
  return (
    <div className="auth">
      <section className="auth-intro">
        <Logo />
        <h1>Lost on campus. <br />Found by someone.</h1>
        <p>Report what you lost or found at UMY, search every open report, and collect your item once an admin confirms it is yours.</p>
      </section>
      <main><h2>{title}</h2>{children}</main>
    </div>
  );
}

export function LoginPage() {
  const { user, isAdmin, login } = useAuth();
  const location = useLocation();
  const form = useForm({ email: location.state?.email || '', password: '' });
  if (user) return <Navigate to={location.state?.from || (isAdmin ? '/admin' : '/')} replace />;

  const check = (v) => ({
    ...(!v.email.trim() && { email: 'Email is required' }), ...(!v.password && { password: 'Password is required' }),
  });
  return (
    <AuthLayout title="Log in">
      {location.state?.registered && <p className="notice" role="status">Your account is ready. Log in to continue.</p>}
      <form noValidate onSubmit={form.submit((v) => login(v.email, v.password), check)}>
        <Field label="Email" type="email" autoComplete="username" {...form.bind('email')} />
        <Field label="Password" type="password" autoComplete="current-password" {...form.bind('password')} />
        <FormError>{form.message}</FormError>
        <Button type="submit" busy={form.busy}>Log in</Button>
      </form>
      <p>New here? <Link to="/register">Create a student account</Link></p>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const form = useForm({ fullName: '', nim: '', email: '', phone: '', password: '', confirm: '' });
  if (user) return <Navigate to="/" replace />;

  const register = async ({ confirm, ...values }) => {
    await publicApi('/api/auth/register', values);
    navigate('/login', { state: { registered: true, email: values.email.trim() } });
  };
  const check = (v) => (v.password !== v.confirm ? { confirm: 'Passwords do not match' } : {});
  return (
    <AuthLayout title="Create a student account">
      <form noValidate onSubmit={form.submit(register, check)}>
        <Field label="Full name" autoComplete="name" {...form.bind('fullName')} />
        <Field label="NIM" inputMode="numeric" {...form.bind('nim')} />
        <Field label="Email" type="email" autoComplete="username" {...form.bind('email')} />
        <Field label="Phone (optional)" type="tel" autoComplete="tel" {...form.bind('phone')} />
        <Field label="Password" type="password" autoComplete="new-password" hint="At least 8 characters, with letters and numbers" {...form.bind('password')} />
        <Field label="Repeat password" type="password" autoComplete="new-password" {...form.bind('confirm')} />
        <FormError>{form.message}</FormError>
        <Button type="submit" busy={form.busy}>Create account</Button>
      </form>
      <p>Already registered? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  );
}
