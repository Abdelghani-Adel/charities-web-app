import { createFileRoute } from '@tanstack/react-router'
import { DistributionsList } from '@/distributions/distributions-list'

export const Route = createFileRoute('/_app/charity/distributions/')({
  component: DistributionsList,
})
