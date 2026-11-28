import { LoginForm } from '@/features/auth/LoginForm'
import { paths } from '@/app/router/paths'

export default function AdminLoginPage() {
  return (
    <LoginForm
      title="HQ Sign In"
      intro="Sign in with your HQ administrator account."
      redirectTo={paths.admin.root}
    />
  )
}