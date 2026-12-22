import { Outlet, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { areaOf } from '@/auth/access'
import type { CurrentUser } from '@/auth/types'
import { useUser } from '@/auth/use-user'
import { LanguageSwitch } from '@/components/language-switch'
import { MobileMenu } from './mobile-menu'
import { DASHBOARD, findSection } from './nav'
import { SidebarContent } from './sidebar'
import { UserMenu } from './user-menu'

/** Title of the open section, and the charity (or platform) the user works for. */
function useHeading(user: CurrentUser) {
  const { t, i18n } = useTranslation()
  const pathname = useLocation({ select: (l) => l.pathname })
  const [, area, segment] = pathname.split('/')
  const own = areaOf(user)
  // Undefined on pages outside the menu, such as "no access"
  const key =
    area !== own ? undefined : segment ? findSection(own, segment)?.key : DASHBOARD
  const { charity } = user
  const place = charity
    ? (i18n.language === 'en' && charity.nameEn) || charity.nameAr
    : t('app.platform')
  return {
    title: key ? t(`nav.${own}.${key}`) : t('app.name'),
    subtitle: `${place} · ${t('app.city')}`,
  }
}

export function AppShell() {
  const { title, subtitle } = useHeading(useUser())
  return (
    <div className="flex min-h-svh">
      <aside className="sticky top-0 hidden h-svh w-65 shrink-0 shell:block">
        <SidebarContent />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-card px-4 py-3 shell:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <MobileMenu />
            <div className="min-w-0">
              <h2 className="truncate text-lg leading-snug font-bold shell:text-xl">{title}</h2>
              <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <LanguageSwitch className="hidden shell:inline-flex" />
            <UserMenu />
          </div>
        </header>
        <main className="flex w-full max-w-350 flex-1 flex-col gap-4 p-4 shell:gap-6 shell:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
