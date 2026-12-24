import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Link, RouterProvider } from 'react-router-dom';
import '@fontsource-variable/plus-jakarta-sans';
import './styles.css';
import { AuthProvider } from './lib/auth';
import { ToastProvider } from './lib/toast';
import Layout, { RequireUser } from './components/Layout';
import { Empty } from './components/ui';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { AdminReportsPage, BrowsePage, MyReportsPage } from './pages/ReportListPages';
import ReportDetailPage from './pages/ReportDetailPage';
import ReportFormPage from './pages/ReportFormPage';
import { AdminClaimsPage, ClaimDetailPage, EditClaimPage, MyClaimsPage, NewClaimPage } from './pages/ClaimPages';
import SavedPage from './pages/SavedPage';
import ProfilePage from './pages/ProfilePage';
import { CategoriesPage, CategoryFormPage, DashboardPage, UserFormPage, UsersPage } from './pages/AdminPages';

const NotFound = () => <div className="page"><Empty title="Page not found">Go back to the <Link to="/">start page</Link>.</Empty></div>;
const Crash = () => <div className="page"><Empty title="Something went wrong"><a href="/">Reload UMYFind</a></Empty></div>;

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage />, errorElement: <Crash /> },
  { path: '/register', element: <RegisterPage />, errorElement: <Crash /> },
  {
    element: <RequireUser />,
    errorElement: <Crash />,
    children: [{
      element: <Layout />,
      children: [
        { path: '/reports/:id', element: <ReportDetailPage /> },
        { path: '/reports/:id/edit', element: <ReportFormPage /> },
        { path: '/claims/:id', element: <ClaimDetailPage /> },
        { path: '/profile', element: <ProfilePage /> },
        {
          element: <RequireUser role="STUDENT" />,
          children: [
            { path: '/', element: <BrowsePage /> },
            { path: '/reports/new', element: <ReportFormPage /> },
            { path: '/my-reports', element: <MyReportsPage /> },
            { path: '/reports/:id/claim', element: <NewClaimPage /> },
            { path: '/claims/:id/edit', element: <EditClaimPage /> },
            { path: '/my-claims', element: <MyClaimsPage /> },
            { path: '/saved', element: <SavedPage /> },
          ],
        },
        {
          element: <RequireUser role="ADMIN" />,
          children: [
            { path: '/admin', element: <DashboardPage /> },
            { path: '/admin/reports', element: <AdminReportsPage /> },
            { path: '/admin/claims', element: <AdminClaimsPage /> },
            { path: '/admin/categories', element: <CategoriesPage /> },
            { path: '/admin/categories/new', element: <CategoryFormPage /> },
            { path: '/admin/categories/:id', element: <CategoryFormPage /> },
            { path: '/admin/users', element: <UsersPage /> },
            { path: '/admin/users/new', element: <UserFormPage /> },
            { path: '/admin/users/:id', element: <UserFormPage /> },
          ],
        },
        { path: '*', element: <NotFound /> },
      ],
    }],
  },
]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider><ToastProvider><RouterProvider router={router} /></ToastProvider></AuthProvider>
  </StrictMode>,
);
