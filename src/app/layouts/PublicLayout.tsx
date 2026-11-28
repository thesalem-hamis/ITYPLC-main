import { Outlet } from 'react-router-dom'

import footerLogo from '@/assets/footer.jpeg'
import { PublicNavbar } from '@/components/shared/PublicNavbar'
import { PageContainer } from '@/components/shared/PageContainer'
import { ThemeToggle } from '@/components/shared/ThemeToggle'

export function PublicLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <PublicNavbar />

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border py-6 text-sm text-muted-foreground">
        <PageContainer className="flex items-center gap-3">
          <img
            src={footerLogo}
            alt="Teens Ministry logo"
            className="size-9 shrink-0 rounded-full object-cover"
          />
          <p>© ITYPLC 2027. All rights reserved.</p>
        </PageContainer>
      </footer>

      <ThemeToggle />
    </div>
  )
}

