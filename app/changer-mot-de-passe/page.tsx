'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AuthShell, { champ, boutonPrincipal } from '@/components/AuthShell'

export default function ChangerMotDePasse() {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')

    if (password.length < 8) {
      setErreur('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (password !== confirmation) {
      setErreur('Les deux mots de passe ne correspondent pas.')
      return
    }

    setChargement(true)
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setChargement(false)
      setErreur(error.message)
      return
    }

    const res = await fetch('/api/mot-de-passe', { method: 'POST' })
    setChargement(false)
    if (!res.ok) {
      setErreur('Mot de passe changé, mais la mise à jour du profil a échoué. Réessayez.')
      return
    }

    router.push('/')
    router.refresh()
  }

  return (
    <AuthShell
      accueilTitre="Sécurisez votre compte"
      accueilTexte="Votre mot de passe a été réinitialisé par l'administrateur. Choisissez-en un nouveau, que vous seul connaissez."
      titre="Nouveau mot de passe"
    >
      <form onSubmit={soumettre} className="flex flex-col gap-4">
        <input className={champ} type="password" required minLength={8}
          placeholder="Nouveau mot de passe"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <input className={champ} type="password" required minLength={8}
          placeholder="Confirmer le mot de passe"
          value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />

        {erreur && (
          <p className="rounded-xl bg-accent/20 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
        )}

        <button type="submit" disabled={chargement} className={boutonPrincipal}>
          {chargement ? 'Enregistrement...' : 'ENREGISTRER'}
        </button>
      </form>
    </AuthShell>
  )
}