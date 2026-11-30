import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedRoute } from '@/features/auth/ProtectedRoute'
import { AdminLayout } from '@/app/layouts/AdminLayout'
import { PublicLayout } from '@/app/layouts/PublicLayout'
import { ZoneLayout } from '@/app/layouts/ZoneLayout'
import AboutPage from '@/pages/public/AboutPage'
import ContactPage from '@/pages/public/ContactPage'
import FAQsPage from '@/pages/public/FAQsPage'
// import HighlightsPage from '@/pages/public/HighlightsPage'
import HomePage from '@/pages/public/HomePage'
// import PreparationPage from '@/pages/public/PreparationPage'
import RegistrationPage from '@/pages/public/RegistrationPage'
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage'
import AdminLoginPage from '@/pages/admin/AdminLoginPage'
import ExportsPage from '@/pages/admin/ExportsPage'
import ImportsPage from '@/pages/admin/ImportsPage'
import NotFoundPage from '@/pages/admin/NotFoundPage'
import ParticipantsPage from '@/pages/admin/ParticipantsPage'
import PaymentsPage from '@/pages/admin/PaymentsPage'
import StaffPage from '@/pages/admin/StaffPage'
import ZonesPage from '@/pages/admin/ZonesPage'
import SetPasswordPage from '@/pages/auth/SetPasswordPage'
import ZoneBulkUploadPage from '@/pages/zone/ZoneBulkUploadPage'
import ZoneDashboardPage from '@/pages/zone/ZoneDashboardPage'
import ZoneLoginPage from '@/pages/zone/ZoneLoginPage'
import ZoneParticipantsPage from '@/pages/zone/ZoneParticipantsPage'
import ZonePaymentsPage from '@/pages/zone/ZonePaymentsPage'
import GalleryPage from '@/pages/public/GalleryPage'

// Private areas sit behind ProtectedRoute (a UX guard; Row Level Security is the real enforcement).
export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <Navigate to="/register" replace /> },
      { path: '/home', element: <HomePage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/gallery', element: <GalleryPage /> },
      { path: '/faqs', element: <FAQsPage /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/register', element: <RegistrationPage /> },
    ],
  },
  { path: '/admin/login', element: <AdminLoginPage /> },
  { path: '/zone/login', element: <ZoneLoginPage /> },
  { path: '/auth/set-password', element: <SetPasswordPage /> },
  {
    element: <ProtectedRoute role="hq_admin" loginPath="/admin/login" />,
    children: [
      {
        path: '/admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: 'participants', element: <ParticipantsPage /> },
          { path: 'staff', element: <StaffPage /> },
          { path: 'zones', element: <ZonesPage /> },
          { path: 'payments', element: <PaymentsPage /> },
          { path: 'imports', element: <ImportsPage /> },
          { path: 'exports', element: <ExportsPage /> },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute role="zone_staff" loginPath="/zone/login" />,
    children: [
      {
        path: '/zone',
        element: <ZoneLayout />,
        children: [
          { index: true, element: <ZoneDashboardPage /> },
          { path: 'participants', element: <ZoneParticipantsPage /> },
          { path: 'bulk-upload', element: <ZoneBulkUploadPage /> },
          { path: 'payments', element: <ZonePaymentsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])


// import { createBrowserRouter } from 'react-router-dom'
// import { AdminLayout } from '@/app/layouts/AdminLayout'
// import { PublicLayout } from '@/app/layouts/PublicLayout'
// import { ZoneLayout } from '@/app/layouts/ZoneLayout'
// import AboutPage from '@/pages/public/AboutPage'
// import ContactPage from '@/pages/public/ContactPage'
// import FAQsPage from '@/pages/public/FAQsPage'
// import HomePage from '@/pages/public/HomePage'
// import GalleryPage from '@/pages/public/GalleryPage'
// import RegistrationPage from '@/pages/public/RegistrationPage'
// import AdminDashboardPage from '@/pages/admin/AdminDashboardPage'
// import AdminLoginPage from '@/pages/admin/AdminLoginPage'
// import ExportsPage from '@/pages/admin/ExportsPage'
// import ImportsPage from '@/pages/admin/ImportsPage'
// import NotFoundPage from '@/pages/admin/NotFoundPage'
// import ParticipantsPage from '@/pages/admin/ParticipantsPage'
// import PaymentsPage from '@/pages/admin/PaymentsPage'
// import ZonesPage from '@/pages/admin/ZonesPage'
// import ZoneBulkUploadPage from '@/pages/zone/ZoneBulkUploadPage'
// import ZoneDashboardPage from '@/pages/zone/ZoneDashboardPage'
// import ZoneLoginPage from '@/pages/zone/ZoneLoginPage'
// import ZoneParticipantsPage from '@/pages/zone/ZoneParticipantsPage'
// import ZonePaymentsPage from '@/pages/zone/ZonePaymentsPage'

// // No route guards yet: authentication and authorization arrive in Phase 4.
// export const router = createBrowserRouter([
//   {
//     element: <PublicLayout />,
//     children: [
//       { path: '/', element: <HomePage /> },
//       { path: '/about', element: <AboutPage /> },
//       { path: '/gallery', element: <GalleryPage /> },
//       { path: '/faqs', element: <FAQsPage /> },
//       { path: '/contact', element: <ContactPage /> },
//       { path: '/register', element: <RegistrationPage /> },
//     ],
//   },
//   { path: '/admin/login', element: <AdminLoginPage /> },
//   { path: '/zone/login', element: <ZoneLoginPage /> },
//   {
//     path: '/admin',
//     element: <AdminLayout />,
//     children: [
//       { index: true, element: <AdminDashboardPage /> },
//       { path: 'participants', element: <ParticipantsPage /> },
//       { path: 'zones', element: <ZonesPage /> },
//       { path: 'payments', element: <PaymentsPage /> },
//       { path: 'imports', element: <ImportsPage /> },
//       { path: 'exports', element: <ExportsPage /> },
//     ],
//   },
//   {
//     path: '/zone',
//     element: <ZoneLayout />,
//     children: [
//       { index: true, element: <ZoneDashboardPage /> },
//       { path: 'participants', element: <ZoneParticipantsPage /> },
//       { path: 'bulk-upload', element: <ZoneBulkUploadPage /> },
//       { path: 'payments', element: <ZonePaymentsPage /> },
//     ],
//   },
//   { path: '*', element: <NotFoundPage /> },
// ])