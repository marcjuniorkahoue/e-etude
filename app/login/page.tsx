'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AuthShell, { champ, boutonPrincipal } from '@/components/AuthShell'

export default function Login() {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setChargement(true)

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setChargement(false)
      if (error.message.includes('Invalid login')) setErreur('Email ou mot de passe incorrect.')
      else if (error.message.includes('not confirmed')) setErreur("Confirmez d'abord votre email avec le lien reçu.")
      else setErreur(error.message)
      return
    }

    // Mot de passe temporaire défini par l'admin ?
    const { data: profil } = await supabase
      .from('profiles')
      .select('must_change_password')
      .eq('id', data.user.id)
      .single()

    router.push(profil?.must_change_password ? '/changer-mot-de-passe' : '/')
    router.refresh()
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

        {erreur && (
          <p className="rounded-xl bg-accent/20 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
        )}

        <button type="submit" disabled={chargement} className={boutonPrincipal}>
          {chargement ? 'Connexion...' : 'SE CONNECTER'}
        </button>

        <p className="text-center text-xs text-gray-600">
          Mot de passe oublié ? Contactez l'administrateur du groupe.
        </p>
      </form>

      <p className="mt-5 text-center text-sm">
        Pas encore de compte ?{' '}
        <Link href="/inscription" className="font-bold text-primary underline">S'inscrire</Link>
      </p>
    </AuthShell>
  )
}