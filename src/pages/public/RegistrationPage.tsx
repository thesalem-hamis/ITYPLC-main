import { PageHeader } from '@/components/shared/PageHeader'
import { Section } from '@/components/shared/Section'
import { RegistrationForm } from '@/features/registration/RegistrationForm'

export default function RegistrationPage() {
  return (
    <>
      <PageHeader title="Register for ITYPLC 2027" intro="Registration is online and goes through your zone. Payment is made separately, outside this website." />
      <Section>
        <RegistrationForm />
      </Section>
    </>
  )
}
