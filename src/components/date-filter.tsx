import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { isDay } from '@/lib/use-filters'

/** Filters a list from or until a day. A year being typed stays here until it is whole. */
export function DateFilter({
  label,
  value,
  onValueChange,
}: {
  label: string
  value: string | null
  onValueChange: (day: string | null) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="flex items-center gap-2 text-muted-foreground">
      <span className="shrink-0">{label}</span>
      <Input
        type="date"
        className="sm:w-40"
        value={draft ?? value ?? ''}
        onChange={(e) => {
          const day = e.target.value
          const done = !day || isDay(day)
          setDraft(done ? null : day)
          if (done) onValueChange(day || null)
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  )
}
