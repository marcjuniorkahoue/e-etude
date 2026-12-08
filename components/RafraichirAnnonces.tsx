'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function RafraichirAnnonces() {
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    const canal = supabase
      .channel('annonces')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'announcements' },
        () => router.refresh()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(canal)
    }
  }, [router])

  return null
}