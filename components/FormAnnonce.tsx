'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const champ =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40'

export default function FormAnnonce() {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [titre, setTitre] = useState('')
  const [contenu, setContenu] = useState('')
  const [erreur, setErreur] = useState('')
  const [succes, setSucces] = useState('')
  const [chargement, setChargement] = useState(false)

  const publier = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setSucces('')
    setChargement(true)

    const { error } = await supabase
      .from('announcements')
      .insert({ title: titre.trim(), content: contenu.trim() })
    setChargement(false)

    if (error) {
      setErreur(error.message)
      return
    }
    setSucces('Annonce publiée.')
    setTitre('')
    setContenu('')
    router.refresh()
  }

  return (
    <form onSubmit={publier} className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold text-primary">Publier une annonce</h2>

      <input className={champ} placeholder="Titre" required value={titre}
        onChange={(e) => setTitre(e.target.value)} />

      <textarea className={champ} rows={4} placeholder="Message" required value={contenu}
        onChange={(e) => setContenu(e.target.value)} />

      {erreur && (
        <p className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
      )}
      {succes && (
        <p className="rounded-lg bg-logo-green/20 px-3 py-2 text-sm text-primary">{succes}</p>
      )}

      <button
        type="submit"
        disabled={chargement}
        className="rounded-lg bg-primary px-4 py-2 font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
      >
        {chargement ? 'Publication...' : 'Publier'}
      </button>
    </form>
  )
}