import { createFileRoute } from '@tanstack/react-router'
import { NotificationsList } from '@/notifications/notifications-list'

export const Route = createFileRoute('/_app/charity/notifications')({
  component: NotificationsList,
})
