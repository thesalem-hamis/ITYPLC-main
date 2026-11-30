import { LoginForm } from '@/features/auth/LoginForm'
import { paths } from '@/app/router/paths'

export default function ZoneLoginPage() {
  return (
    <LoginForm
      title="Zone Admin Sign In"
      intro="Sign in with the account provided for your zone."
      redirectTo={paths.zone.root}
    />
  )
}