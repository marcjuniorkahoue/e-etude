'use client'

import { useEffect } from 'react'
import { definirBadge } from '@/lib/badge'

// Enregistre « vu » une seconde et demie après l'ouverture de la page,
// puis met à jour le chiffre sur l'icône
export default function MarquerVu({ type }: { type: 'annonces' | 'cours' }) {
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const res = await fetch('/api/vu', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type }),
        })
        if (res.ok) {
          const json = await res.json()
          definirBadge(Number(json.restant) || 0)
        }
      } catch {
        // sans conséquence
      }
    }, 1500)
    return () => clearTimeout(t)
  }, [type])

  return null
}