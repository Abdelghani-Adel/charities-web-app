import { createFileRoute, notFound } from '@tanstack/react-router'
import { requireAny } from '@/auth/access'
import { findSection } from '@/layout/nav'
import { SectionPlaceholder } from '@/layout/section-placeholder'

/** Sections without a screen yet. A real route file (such as charity/reports.tsx) takes over its path. */
export const Route = createFileRoute('/_app/charity/$section')({
  beforeLoad: ({ context, params }) => {
    const section = findSection('charity', params.section)
    if (!section) throw notFound()
    requireAny(context.user, ...(section.anyOf ?? []))
  },
  component: SectionPlaceholder,
})
