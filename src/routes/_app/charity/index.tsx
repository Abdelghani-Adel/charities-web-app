import { createFileRoute } from '@tanstack/react-router'
import { CharityDashboard } from '@/dashboard/charity-dashboard'

export const Route = createFileRoute('/_app/charity/')({ component: CharityDashboard })
