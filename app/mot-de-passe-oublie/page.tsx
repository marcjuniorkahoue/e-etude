'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import AuthShell, { champ, boutonPrincipal } from '@/components/AuthShell'

export default function MotDePasseOublie() {
  const [supabase] = useState(() => createClient())
  const [email, setEmail] = useState('')
  const [envoye, setEnvoye] = useState(false)
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setChargement(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${location.origin}/auth/recuperation`,
    })
    setChargement(false)

    if (error) {
      setErreur(
        error.status === 429
          ? 'Trop de demandes. Patientez quelques minutes, puis réessayez.'
          : error.message
      )
      return
    }
    setEnvoye(true)
  }

  return (
    <AuthShell
      accueilTitre="Mot de passe oublié ?"
      accueilTexte="Pas de panique : indiquez votre email et nous vous envoyons un lien pour en choisir un nouveau."
      titre="Réinitialisation"
    >
      {envoye ? (
        <>
          <p className="text-center text-sm">
            Si un compte existe pour <strong>{email}</strong>, un email contenant un lien de
            réinitialisation vient d'être envoyé. Ouvrez ce lien <strong>dans ce même navigateur</strong>.
            Pensez à regarder dans vos courriers indésirables.
          </p>
          <p className="mt-5 text-center text-sm">
            <Link href="/login" className="font-bold text-primary underline">Retour à la connexion</Link>
          </p>
        </>
      ) : (
        <>
          <form onSubmit={soumettre} className="flex flex-col gap-4">
            <input className={champ} placeholder="Email" type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)} />

            {erreur && (
              <p className="rounded-xl bg-accent/20 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
            )}

            <button type="submit" disabled={chargement} className={boutonPrincipal}>
              {chargement ? 'Envoi...' : 'ENVOYER LE LIEN'}
            </button>
          </form>
          <p className="mt-5 text-center text-sm">
            <Link href="/login" className="font-bold text-primary underline">Retour à la connexion</Link>
          </p>
        </>
      )}
    </AuthShell>
  )
}