import { Link } from '@tanstack/react-router'
import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { areaOf } from '@/auth/access'
import { useLogout } from '@/auth/use-logout'
import { useUser } from '@/auth/use-user'
import { Brand } from './brand'
import { DASHBOARD, visibleNav } from './nav'

const itemClass =
  'flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-start font-medium outline-none hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:opacity-50 aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-semibold aria-[current=page]:text-sidebar-accent-foreground [&_svg]:size-5 [&_svg]:shrink-0'

/** Brand, the items this user may open, and sign out. Used by the fixed sidebar and the mobile drawer. */
export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation()
  const user = useUser()
  const area = areaOf(user)
  const logout = useLogout()

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto bg-sidebar px-4 py-6 text-sm text-sidebar-foreground">
      <Brand tagline={t(`app.tagline.${area}`)} />
      <nav aria-label={t('layout.mainMenu')} className="flex flex-1 flex-col gap-1">
        {visibleNav(user, area).map(({ key, icon: Icon }) => {
          const content = (
            <>
              <Icon aria-hidden />
              <span>{t(`nav.${area}.${key}`)}</span>
            </>
          )
          return key === DASHBOARD ? (
            <Link
              key={key}
              to={`/${area}`}
              activeOptions={{ exact: true }}
              className={itemClass}
              onClick={onNavigate}
            >
              {content}
            </Link>
          ) : (
            <Link
              key={key}
              to={`/${area}/$section`}
              params={{ section: key }}
              className={itemClass}
              onClick={onNavigate}
            >
              {content}
            </Link>
          )
        })}
      </nav>
      <button
        type="button"
        className={itemClass}
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        <LogOut aria-hidden className="rtl:rotate-180" />
        {t('auth.logout')}
      </button>
    </div>
  )
}
