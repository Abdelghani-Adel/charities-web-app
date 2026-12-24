import { Outlet, useLocation } from '@tanstack/react-router'
import { useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { areaOf } from '@/auth/access'
import type { CurrentUser } from '@/auth/types'
import { useUser } from '@/auth/use-user'
import { LanguageSwitch } from '@/components/language-switch'
import { NotificationBell } from '@/notifications/bell'
import { CONTENT_ID } from './content-id'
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
  // Opened from the bell, not from the menu
  const news = segment === 'notifications' && area === own
  const { charity } = user
  const place = charity
    ? (i18n.language === 'en' && charity.nameEn) || charity.nameAr
    : t('app.platform')
  return {
    title: key ? t(`nav.${own}.${key}`) : t(news ? 'notifications.title' : 'app.name'),
    subtitle: `${place} · ${t('app.city')}`,
  }
}

/** The menu and header stay put; only the content below the header scrolls. */
export function AppShell() {
  const { t } = useTranslation()
  const { title, subtitle } = useHeading(useUser())
  const app = t('app.name')
  // The section only: a person's name must not end up in the browser's history.
  // Before the effects of the page inside, so a report can still name itself
  useLayoutEffect(() => {
    document.title = title === app ? app : `${title} · ${app}`
  }, [title, app])
  return (
    <div className="flex h-dvh overflow-hidden print:block print:h-auto print:overflow-visible">
      <aside className="hidden w-65 shrink-0 shell:block print:hidden">
        <SidebarContent />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col print:block">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b bg-card px-4 py-3 shell:px-8 print:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <MobileMenu />
            <div className="min-w-0">
              <h2 className="truncate text-lg leading-snug font-bold shell:text-xl">{title}</h2>
              <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 shell:gap-4">
            <NotificationBell />
            <LanguageSwitch className="hidden shell:inline-flex" />
            <UserMenu />
          </div>
        </header>
        {/* The gutter is kept free, so content does not move when the scrollbar comes and goes */}
        <div
          id={CONTENT_ID}
          data-scroll-restoration-id={CONTENT_ID}
          className="relative flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable] print:block print:overflow-visible"
        >
          <main className="flex w-full max-w-350 flex-[1_0_auto] flex-col gap-4 p-4 shell:gap-6 shell:p-8 print:block print:max-w-none print:p-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
