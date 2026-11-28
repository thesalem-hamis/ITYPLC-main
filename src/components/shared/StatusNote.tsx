import { GlassCard } from './GlassCard'

export function StatusNote({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <GlassCard className="max-w-2xl">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 text-muted-foreground">{children}</p>
    </GlassCard>
  )
}
