'use client'

import { useState } from 'react'

export default function BoutonReinitialiser({ userId, nom }: { userId: string; nom: string }) {
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const lancer = async () => {
    if (!confirm(`Réinitialiser le mot de passe de ${nom} ?`)) return
    setErreur('')
    setChargement(true)

    const res = await fetch('/api/admin/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    })
    const json = await res.json()
    setChargement(false)

    if (!res.ok) setErreur(json.error ?? 'Erreur')
    else setMotDePasse(json.password)
  }

  if (motDePasse) {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <code className="rounded bg-logo-green/20 px-2 py-1 font-mono text-sm font-bold">
            {motDePasse}
          </code>
          <button
            onClick={() => navigator.clipboard.writeText(motDePasse)}
            className="text-xs text-primary underline"
          >
            Copier
          </button>
        </div>
        <p className="text-[11px] text-gray-500">Affiché une seule fois. Transmettez-le à l'élève.</p>
      </div>
    )
  }

  return (
    <div>
      <button
        onClick={lancer}
        disabled={chargement}
        className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:opacity-60"
      >
        {chargement ? '...' : 'Réinitialiser'}
      </button>
      {erreur && <p className="mt-1 text-xs text-accent-dark">{erreur}</p>}
    </div>
  )
}