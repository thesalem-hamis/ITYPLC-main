import { PageContainer } from './PageContainer'

interface PlaceholderPageProps {
  title: string
  description?: string
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <PageContainer className="py-10">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-muted-foreground">{description ?? 'Placeholder page. Content arrives in a later phase.'}</p>
    </PageContainer>
  )
}
