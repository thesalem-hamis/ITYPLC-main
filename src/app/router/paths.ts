export const paths = {
  public: {
    root: '/',
    home: '/home',
    about: '/about',
    gallery: '/gallery',
    faqs: '/faqs',
    contact: '/contact',
    register: '/register',
  },
  admin: {
    login: '/admin/login',
    root: '/admin',
    participants: '/admin/participants',
    staff: '/admin/staff',
    zones: '/admin/zones',
    payments: '/admin/payments',
    imports: '/admin/imports',
    exports: '/admin/exports',
  },
  auth: {
    setPassword: '/auth/set-password',
  },
  zone: {
    login: '/zone/login',
    root: '/zone',
    participants: '/zone/participants',
    bulkUpload: '/zone/bulk-upload',
    payments: '/zone/payments',
  },
} as const

// export const paths = {
//   public: {
//     home: '/',
//     about: '/about',
//     gallery: '/gallery',
//     faqs: '/faqs',
//     contact: '/contact',
//     register: '/register',
//   },
//   admin: {
//     login: '/admin/login',
//     root: '/admin',
//     participants: '/admin/participants',
//     zones: '/admin/zones',
//     payments: '/admin/payments',
//     imports: '/admin/imports',
//     exports: '/admin/exports',
//   },
//   zone: {
//     login: '/zone/login',
//     root: '/zone',
//     participants: '/zone/participants',
//     bulkUpload: '/zone/bulk-upload',
//     payments: '/zone/payments',
//   },
// } as const