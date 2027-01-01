import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AdminLayout } from '@/app/layouts/AdminLayout'
import { PublicLayout } from '@/app/layouts/PublicLayout'
import { ZoneLayout } from '@/app/layouts/ZoneLayout'
import { RequireRole } from '@/app/router/guards'
import AboutPage from '@/pages/public/AboutPage'
import ContactPage from '@/pages/public/ContactPage'
import FAQsPage from '@/pages/public/FAQsPage'
import HomePage from '@/pages/public/HomePage'
import RegistrationPage from '@/pages/public/RegistrationPage'
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage'
import AdminLoginPage from '@/pages/admin/AdminLoginPage'
import NotFoundPage from '@/pages/admin/NotFoundPage'
import ParticipantsPage from '@/pages/admin/ParticipantsPage'
import PaymentsPage from '@/pages/admin/PaymentsPage'
import ZonesPage from '@/pages/admin/ZonesPage'
import ZoneBulkUploadPage from '@/pages/zone/ZoneBulkUploadPage'
import ZoneBooksPage from '@/pages/zone/ZoneBooksPage'
import ZoneDashboardPage from '@/pages/zone/ZoneDashboardPage'
import ZoneLoginPage from '@/pages/zone/ZoneLoginPage'
import ZoneParticipantsPage from '@/pages/zone/ZoneParticipantsPage'
import ZonePaymentsPage from '@/pages/zone/ZonePaymentsPage'
import GalleryPage from '@/pages/public/GalleryPage'
import ZoneAddDelegatePage from '@/pages/zone/ZoneAddDelegatePage'
import TicketPage from '@/pages/public/TicketPage'
import OfflineRegistrationPage from '@/pages/public/OfflineRegistrationPage'
import OfflineConfirmationPage from '@/pages/public/OfflineConfirmationPage'
import KingsPassPage from '@/pages/admin/KingsPassPage'
import KingsChatNotificationsPage from '@/pages/admin/KingsChatNotificationsPage'
import DelegateTargetsPage from '@/pages/admin/DelegateTargetsPage'

// Private areas sit behind RequireRole (a UX guard; Row Level Security is the
// real enforcement).
export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      // The site opens on Home
      { path: '/', element: <Navigate to="/home" replace /> },
      { path: '/home', element: <HomePage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/gallery', element: <GalleryPage /> },
      { path: '/faqs', element: <FAQsPage /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/register', element: <RegistrationPage /> },
      { path: '/registrationoffline', element: <OfflineRegistrationPage /> },
      { path: '/offlineconfirmation', element: <OfflineConfirmationPage /> },
      { path: '/ticket/:token', element: <TicketPage /> },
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
      { path: 'delegates', element: <ParticipantsPage /> },
      { path: 'zones', element: <ZonesPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'kings-chat-notifications', element: <KingsChatNotificationsPage /> },
      { path: 'imports', element: <Navigate to='/admin/kings-chat-notifications' replace /> },
      { path: 'exports', element: <Navigate to='/admin/kings-chat-notifications' replace /> },
      { path: 'kingspass', element: <KingsPassPage /> },
      { path: 'tools-pass', element: <Navigate to='/admin/kingspass' replace /> },
      { path: 'delegate-targets', element: <DelegateTargetsPage /> },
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
      { path: 'delegates', element: <ZoneParticipantsPage /> },
      { path: 'add-delegate', element: <ZoneAddDelegatePage /> },
      { path: 'books', element: <ZoneBooksPage /> },
      { path: 'bulk-upload', element: <ZoneBulkUploadPage /> },
      { path: 'payments', element: <ZonePaymentsPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])