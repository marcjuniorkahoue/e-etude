'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function BoutonSupprimerCompte({ userId, nom }: { userId: string; nom: string }) {
  const router = useRouter()
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const supprimer = async () => {
    if (
      !confirm(
        `Supprimer définitivement le compte de ${nom} ?\n\nSes messages du forum seront aussi supprimés. Cette action est irréversible.`
      )
    )
      return

    setErreur('')
    setChargement(true)
    const res = await fetch('/api/admin/delete-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    })
    const json = await res.json()
    setChargement(false)

    if (!res.ok) setErreur(json.error ?? 'Erreur')
    else router.refresh()
  }

  return (
    <div>
      <button
        onClick={supprimer}
        disabled={chargement}
        className="rounded-lg border border-accent-dark px-3 py-1.5 text-sm font-semibold text-accent-dark transition hover:bg-accent-dark hover:text-white disabled:opacity-60"
      >
        {chargement ? '...' : 'Supprimer'}
      </button>
      {erreur && <p className="mt-1 text-xs text-accent-dark">{erreur}</p>}
    </div>
  )
}