import { Search } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import { Input } from '@/components/ui/input'
import { SEARCH_KEY } from '@/layout/search-key'

/** Searches once typing pauses. */
export function SearchBox({
  label,
  value,
  onSearch,
}: {
  label: string
  value: string
  onSearch: (text: string) => void
}) {
  const [text, setText] = useState(value)
  // The value last asked for here; any other came from outside, such as "clear filters"
  const [asked, setAsked] = useState(value)
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value !== asked) {
      setAsked(value)
      setText(value)
    }
  }

  const search = useEffectEvent(() => {
    const wanted = text.trim()
    if (wanted === value) return
    setAsked(wanted)
    onSearch(wanted)
  })
  useEffect(() => {
    const timer = setTimeout(() => search(), 300)
    return () => clearTimeout(timer)
  }, [text])

  return (
    <div className="relative w-full sm:max-w-105">
      <Search
        aria-hidden
        className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        className="peer ps-9"
        aria-label={label}
        aria-keyshortcuts="Control+K Meta+K"
        placeholder={label}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <kbd
        aria-hidden
        className="pointer-events-none absolute end-3 top-1/2 hidden -translate-y-1/2 rounded border bg-muted px-1.5 font-sans text-xs text-muted-foreground peer-focus:hidden peer-not-placeholder-shown:hidden shell:block"
      >
        <bdi dir="ltr">{SEARCH_KEY}</bdi>
      </kbd>
    </div>
  )
}
