import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
'use client'

import { useEffect } from 'react'

// Enregistre « vu » une seconde et demie après l'ouverture de la page
export default function MarquerVu({ type }: { type: 'annonces' | 'cours' }) {
  useEffect(() => {
    const t = setTimeout(() => {
      fetch('/api/vu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      }).catch(() => {})
    }, 1500)
    return () => clearTimeout(t)
  }, [type])

  return null
}