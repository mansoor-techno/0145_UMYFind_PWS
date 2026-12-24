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
        {
          element: <RequireUser role="STUDENT" />,
          children: [
            { path: '/', element: <BrowsePage /> },
            { path: '/reports/new', element: <ReportFormPage /> },
            { path: '/my-reports', element: <MyReportsPage /> },
          ],
        },
        {
          element: <RequireUser role="ADMIN" />,
          children: [
            { path: '/admin/reports', element: <AdminReportsPage /> },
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
