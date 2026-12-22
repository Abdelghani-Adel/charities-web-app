import { createFileRoute } from '@tanstack/react-router'
import { PlatformDashboard } from '@/dashboard/platform-dashboard'

export const Route = createFileRoute('/_app/admin/')({ component: PlatformDashboard })
