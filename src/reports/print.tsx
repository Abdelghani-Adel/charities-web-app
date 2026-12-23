import { Printer } from 'lucide-react'
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

const PrintContext = createContext({ whole: false, ready: () => {} })

/**
 * Paper gets every row, while the screen shows the first ones. So printing asks
 * the open part of the report for all its rows, and starts once they are there.
 */
export function PrintProvider({ children }: { children: (button: ReactNode) => ReactNode }) {
  const { t } = useTranslation()
  const [whole, setWhole] = useState(false)
  const asked = useRef(false)
  useEffect(() => {
    const done = () => setWhole(false)
    window.addEventListener('afterprint', done)
    return () => window.removeEventListener('afterprint', done)
  }, [])
  const ready = () => {
    if (!asked.current) return
    asked.current = false
    window.print()
  }
  return (
    <PrintContext value={{ whole, ready }}>
      {children(
        <Button
          className="col-span-2 sm:ms-auto"
          onClick={() => {
            asked.current = true
            // Still whole when a browser did not say that the last print ended
            if (whole) ready()
            else setWhole(true)
          }}
        >
          <Printer />
          {t('reports.print')}
        </Button>,
      )}
    </PrintContext>
  )
}

/** Whether to show every row now. Prints as soon as what is shown is what was asked for. */
export function useWhole(settled: boolean) {
  const { whole, ready } = useContext(PrintContext)
  useEffect(() => {
    if (whole && settled) ready()
  })
  return whole
}

export const usePrinting = () => useContext(PrintContext).whole
