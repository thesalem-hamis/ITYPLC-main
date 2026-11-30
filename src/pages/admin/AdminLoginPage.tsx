// import { LoginPageContent } from '@/features/auth/LoginPageContent'

// export default function AdminLoginPage() {
//   return <LoginPageContent title="HQ sign in" description="Sign in with your ITYPLC HQ account." />
// }
import { LoginPageContent } from '@/features/auth/LoginPageContent'

export default function AdminLoginPage() {
  return <LoginPageContent variant="admin" title="Admin sign in" description="Sign in with your ITYPLC HQ admin account." />
}