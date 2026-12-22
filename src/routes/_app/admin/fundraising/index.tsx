import { createFileRoute } from '@tanstack/react-router'
import { CasesList } from '@/fundraising/cases-list'

export const Route = createFileRoute('/_app/admin/fundraising/')({ component: CasesList })
