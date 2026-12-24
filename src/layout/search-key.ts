import { useNavigate } from '@tanstack/react-router'
import { useEffect, useEffectEvent } from 'react'
import { areaOf } from '@/auth/access'
import type { CurrentUser } from '@/auth/types'
import { visibleNav } from './nav'

/** On the keyboard in front of the user */
export const SEARCH_KEY = /Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K'

/** Puts the cursor in the page's search box */
function focusSearch() {
  const box = document.querySelector<HTMLInputElement>('main input[type=search]')
  box?.focus()
  box?.select()
  return !!box
}

/** Ctrl or ⌘ with K searches from anywhere: on this page, or else among the beneficiaries. */
export function useSearchKey(user: CurrentUser) {
  const navigate = useNavigate()
  const search = useEffectEvent(async () => {
    const area = areaOf(user)
    if (focusSearch() || !visibleNav(user, area).some((item) => item.key === 'indigents')) return
    await navigate({ to: `/${area}/indigents` })
    // The list is drawn after the address has changed
    requestAnimationFrame(focusSearch)
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The place of the key, as Arabic keyboards write another letter with it
      if (event.code !== 'KeyK' || !(event.ctrlKey || event.metaKey)) return
      if (event.altKey || event.shiftKey || event.repeat) return
      event.preventDefault()
      // What a dialog asks comes first
      if (!document.querySelector('[role=dialog], [role=alertdialog]')) void search()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
