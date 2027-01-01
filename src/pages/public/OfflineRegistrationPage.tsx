import { HeroStripes } from '@/components/shared/HeroStripes'
import { Section } from '@/components/shared/Section'
import { OfflineRegistrationForm } from '@/features/offline/OfflineRegistrationForm'

export default function OfflineRegistrationPage() {
  return (
    <>
      <HeroStripes />
      <Section>
        <OfflineRegistrationForm />
      </Section>
    </>
  )
}
