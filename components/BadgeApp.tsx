'use client'

import { useEffect } from 'react'
import { definirBadge } from '@/lib/badge'

export default function BadgeApp({ total }: { total: number }) {
  useEffect(() => {
    definirBadge(total)
  }, [total])

  return null
}