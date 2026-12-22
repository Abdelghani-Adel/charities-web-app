import { createFileRoute } from '@tanstack/react-router'
import { Welcome } from '@/layout/welcome'

export const Route = createFileRoute('/_app/charity/')({ component: Welcome })
