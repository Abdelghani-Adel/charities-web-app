import { Link } from '@tanstack/react-router'
import { Globe, KeyRound, LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLogout } from '@/auth/use-logout'
import { useUser } from '@/auth/use-user'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToggleLanguage } from '@/i18n/use-toggle-language'

export function UserMenu() {
  const { t } = useTranslation()
  const user = useUser()
  const logout = useLogout()
  const toggleLanguage = useToggleLanguage()
  const role = t(`roles.${user.role}`)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('layout.userMenu')}
        className="flex items-center gap-2.5 rounded-lg p-1 text-start outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="hidden leading-tight shell:block">
          <b className="block text-sm">{user.fullName}</b>
          <span className="text-xs text-muted-foreground">{role}</span>
        </span>
        <span
          aria-hidden
          className="grid size-9 place-items-center rounded-full bg-primary-soft font-bold text-primary uppercase"
        >
          {user.fullName.trim().charAt(0)}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="shell:hidden">
          <span className="block text-sm text-foreground">{user.fullName}</span>
          {role}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="shell:hidden" />
        <DropdownMenuItem className="py-2 shell:hidden" onSelect={toggleLanguage}>
          <Globe />
          {t('common.otherLanguage')}
        </DropdownMenuItem>
        <DropdownMenuItem className="py-2" asChild>
          <Link to="/change-password">
            <KeyRound />
            {t('auth.changePassword.title')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem className="py-2" variant="destructive" onSelect={() => logout.mutate()}>
          <LogOut className="rtl:rotate-180" />
          {t('auth.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
