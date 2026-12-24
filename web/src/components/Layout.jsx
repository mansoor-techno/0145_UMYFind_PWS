import { useState } from 'react';
import { Link, Navigate, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import {
  Bookmark, CircleUser, ClipboardCheck, ClipboardList, LayoutDashboard, Plus, Search, Shapes, Users,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import Assistant from './Assistant';

const STUDENT_LINKS = [
  ['/', 'Browse', Search], ['/my-reports', 'My reports', ClipboardList], ['/my-claims', 'My claims', ClipboardCheck],
  ['/saved', 'Saved', Bookmark],
];
const ADMIN_LINKS = [
  ['/admin', 'Dashboard', LayoutDashboard], ['/admin/reports', 'Reports', ClipboardList],
  ['/admin/claims', 'Claims', ClipboardCheck], ['/admin/categories', 'Categories', Shapes], ['/admin/users', 'Students', Users],
];

export function Logo() {
  return <span className="logo"><img src="/icon.svg" alt="" width="32" height="32" />UMYFind</span>;
}

// Pages for logged-in users. role: "STUDENT" or "ADMIN" limits them to that role (AUTHZ-3).
export function RequireUser({ role }) {
  const { user, isAdmin, hasLoggedOut } = useAuth();
  const location = useLocation();
  if (!user) {
    const from = hasLoggedOut ? null : location.pathname + location.search;
    return <Navigate to="/login" replace state={{ from }} />;
  }
  if (role && user.role !== role) return <Navigate to={isAdmin ? '/admin' : '/'} replace />;
  return <Outlet />;
}

export default function Layout() {
  const { user, isAdmin } = useAuth();
  const [version, setVersion] = useState(0);
  // Loads the page again after the assistant changed something, but never clears a form.
  const refresh = () => { if (!document.querySelector('#main form')) setVersion((v) => v + 1); };
  const links = isAdmin ? ADMIN_LINKS : STUDENT_LINKS;
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="inner">
          <Link to={isAdmin ? '/admin' : '/'} aria-label="UMYFind home"><Logo /></Link>
          <nav aria-label="Main">
            {links.map(([to, label, Icon]) => (
              <NavLink key={to} to={to} end={to === '/' || to === '/admin'}><Icon size={20} aria-hidden="true" /><span>{label}</span></NavLink>
            ))}
          </nav>
          <div className="row">
            {!isAdmin && <Link className="button accent" to="/reports/new"><Plus size={18} aria-hidden="true" />Report item</Link>}
            <NavLink className="avatar" to="/profile" aria-label={`Profile: ${user.fullName}`} title={user.fullName}><CircleUser size={26} /></NavLink>
          </div>
        </div>
      </header>
      <main id="main"><Outlet key={version} /></main>
      {isAdmin && <Assistant onChanged={refresh} />}
      <ScrollRestoration />
    </>
  );
}
