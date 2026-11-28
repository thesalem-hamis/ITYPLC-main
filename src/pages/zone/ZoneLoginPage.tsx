import { LoginForm } from '@/features/auth/LoginForm'
import { paths } from '@/app/router/paths'

export default function ZoneLoginPage() {
  return (
    <LoginForm
      title="Zone Staff Sign In"
      intro="Sign in with the account provided by your zone."
      redirectTo={paths.zone.root}
    />
  )
}