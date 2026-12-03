import { LoginForm } from '@/features/auth/LoginForm'
import { paths } from '@/app/router/paths'

export default function AdminLoginPage() {
  return (
    <LoginForm
      tone="blue"
      accent="HQ Admin"
      description="Sign in to oversee zones, delegates, payments and exports for ITYPLC 2027."
      title="HQ Sign In"
      intro="Sign in with your HQ administrator account."
      redirectTo={paths.admin.root}
      protectedNote="Protected administrative access"
    />
  )
}