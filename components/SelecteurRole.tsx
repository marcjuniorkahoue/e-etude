'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function SelecteurRole({
  userId,
  valeur,
  roles,
  nom,
}: {
  userId: string
  valeur: string
  roles: { id: number; name: string }[]
  nom: string
}) {
  const router = useRouter()
  const [actuel, setActuel] = useState(valeur)
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const options = [
    { v: 'student', label: 'Élève (aucun droit particulier)' },
    ...roles.map((r) => ({ v: `role:${r.id}`, label: r.name })),
    { v: 'admin', label: 'Administrateur (tous les droits)' },
  ]

  const changer = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nouveau = e.target.value
    if (nouveau === actuel) return

    const label = options.find((o) => o.v === nouveau)?.label ?? nouveau
    const alerte = nouveau === 'admin' ? '\n\nCe compte aura TOUS les droits.' : ''
    if (!confirm(`Attribuer « ${label} » à ${nom} ?${alerte}`)) return

    setErreur('')
    setChargement(true)
    const res = await fetch('/api/admin/set-role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, valeur: nouveau }),
    })
    const json = await res.json()
    setChargement(false)

    if (!res.ok) {
      setErreur(json.error ?? 'Erreur')
      return
    }
    setActuel(nouveau)
    router.refresh()
  }

  return (
    <div>
      <select
        value={actuel}
        onChange={changer}
        disabled={chargement}
        className="max-w-[220px] rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-primary disabled:opacity-60"
      >
        {options.map((o) => (
          <option key={o.v} value={o.v}>{o.label}</option>
        ))}
      </select>
      {erreur && <p className="mt-1 text-xs text-accent-dark">{erreur}</p>}
    </div>
  )
}