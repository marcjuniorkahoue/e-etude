'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AuthShell, { champ, boutonPrincipal } from '@/components/AuthShell'

const MESSAGES: Record<string, string> = {
  confirme: 'Si vous avez cliqué sur le lien de confirmation, votre compte est activé : connectez-vous.',
  lien: "Ce lien est invalide ou expiré. Connectez-vous : si votre email n'est pas confirmé, vous pourrez recevoir un nouveau lien.",
  recuperation:
    "Ce lien de réinitialisation est invalide, expiré, ou a été ouvert dans un autre navigateur. Refaites une demande avec « Mot de passe oublié ».",
}

export default function FormLogin({ info }: { info?: string }) {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState(info ? (MESSAGES[info] ?? '') : '')
  const [nonConfirme, setNonConfirme] = useState(false)
  const [chargement, setChargement] = useState(false)

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setMessage('')
    setNonConfirme(false)
    setChargement(true)

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setChargement(false)
      if (error.message.includes('not confirmed')) {
        setNonConfirme(true)
        setErreur("Votre email n'est pas encore confirmé. Cliquez sur le lien reçu par email.")
      } else if (error.message.includes('Invalid login')) {
        setErreur('Email ou mot de passe incorrect.')
      } else {
        setErreur(error.message)
      }
      return
    }

    const { data: profil } = await supabase
      .from('profiles')
      .select('must_change_password')
      .eq('id', data.user.id)
      .single()

    router.push(profil?.must_change_password ? '/changer-mot-de-passe' : '/')
    router.refresh()
  }

  const renvoyer = async () => {
    setErreur('')
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    })
    if (error) setErreur(error.message)
    else {
      setNonConfirme(false)
      setMessage('Un nouveau lien de confirmation vient de vous être envoyé.')
    }
  }

  return (
    <AuthShell
      accueilTitre="Bon retour !"
      accueilTexte="Connectez-vous pour retrouver vos cours, les annonces et le forum du groupe."
      titre="Connexion"
    >
      <form onSubmit={soumettre} className="flex flex-col gap-4">
        <input className={champ} placeholder="Email" type="email" required
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={champ} placeholder="Mot de passe" type="password" required
          value={password} onChange={(e) => setPassword(e.target.value)} />

        {message && (
          <p className="rounded-xl bg-logo-green/20 px-3 py-2 text-sm text-primary">{message}</p>
        )}
        {erreur && (
          <p className="rounded-xl bg-accent/20 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
        )}
        {nonConfirme && (
          <button type="button" onClick={renvoyer}
            className="text-sm font-semibold text-primary underline">
            Renvoyer le lien de confirmation
          </button>
        )}

        <button type="submit" disabled={chargement} className={boutonPrincipal}>
          {chargement ? 'Connexion...' : 'SE CONNECTER'}
        </button>

        <p className="text-center text-sm">
          <Link href="/mot-de-passe-oublie" className="font-semibold text-primary underline">
            Mot de passe oublié ?
          </Link>
        </p>
      </form>

      <p className="mt-5 text-center text-sm">
        Pas encore de compte ?{' '}
        <Link href="/inscription" className="font-bold text-primary underline">S'inscrire</Link>
      </p>
    </AuthShell>
  )
}