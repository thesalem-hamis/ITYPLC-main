import { createBrowserRouter } from 'react-router-dom'
import { AdminLayout } from '@/app/layouts/AdminLayout'
import { PublicLayout } from '@/app/layouts/PublicLayout'
import { ZoneLayout } from '@/app/layouts/ZoneLayout'
import { RequireRole } from '@/app/router/guards'
import AboutPage from '@/pages/public/AboutPage'
import ContactPage from '@/pages/public/ContactPage'
import FAQsPage from '@/pages/public/FAQsPage'
import HomePage from '@/pages/public/HomePage'
import GalleryPage from '@/pages/public/GalleryPage'
import RegistrationPage from '@/pages/public/RegistrationPage'
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage'
import AdminLoginPage from '@/pages/admin/AdminLoginPage'
import ExportsPage from '@/pages/admin/ExportsPage'
import ImportsPage from '@/pages/admin/ImportsPage'
import NotFoundPage from '@/pages/admin/NotFoundPage'
import ParticipantsPage from '@/pages/admin/ParticipantsPage'
import PaymentsPage from '@/pages/admin/PaymentsPage'
import ZonesPage from '@/pages/admin/ZonesPage'
import ZoneBulkUploadPage from '@/pages/zone/ZoneBulkUploadPage'
import ZoneDashboardPage from '@/pages/zone/ZoneDashboardPage'
import ZoneLoginPage from '@/pages/zone/ZoneLoginPage'
import ZoneParticipantsPage from '@/pages/zone/ZoneParticipantsPage'
import ZonePaymentsPage from '@/pages/zone/ZonePaymentsPage'

// No route guards yet: authentication and authorization arrive in Phase 4.
export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/gallery', element: <GalleryPage /> },
      { path: '/faqs', element: <FAQsPage /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/register', element: <RegistrationPage /> },
    ],
  },
  { path: '/admin/login', element: <AdminLoginPage /> },
  { path: '/zone/login', element: <ZoneLoginPage /> },
  {
    path: '/admin',
    element: (
      <RequireRole allow={['hq_admin']}>
        <AdminLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: 'participants', element: <ParticipantsPage /> },
      { path: 'zones', element: <ZonesPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'imports', element: <ImportsPage /> },
      { path: 'exports', element: <ExportsPage /> },
    ],
  },
  {
    path: '/zone',
    element: (
      <RequireRole allow={['zone_admin']}>
        <ZoneLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: <ZoneDashboardPage /> },
      { path: 'participants', element: <ZoneParticipantsPage /> },
      { path: 'bulk-upload', element: <ZoneBulkUploadPage /> },
      { path: 'payments', element: <ZonePaymentsPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])