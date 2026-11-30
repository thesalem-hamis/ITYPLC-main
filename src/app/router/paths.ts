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
    books: '/admin/books',
    zones: '/admin/zones',
    payments: '/admin/payments',
    imports: '/admin/imports',
    exports: '/admin/exports',
  },
  zone: {
    login: '/zone/login',
    root: '/zone',
    participants: '/zone/participants',
    books: '/zone/books',
    bulkUpload: '/zone/bulk-upload',
    payments: '/zone/payments',
  },
} as const