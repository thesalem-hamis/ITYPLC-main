import { HeroStripes } from '@/components/shared/HeroStripes'
import { Section } from '@/components/shared/Section'
import { RegistrationForm } from '@/features/registration/RegistrationForm'

export default function RegistrationPage() {
  return (
    <>
      <HeroStripes />
      <Section>
        <RegistrationForm />
      </Section>
    </>
  )
}