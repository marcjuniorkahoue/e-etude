'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AuthShell, { champ, boutonPrincipal } from '@/components/AuthShell'

type Diploma = { id: number; name: string; level: number }
type Cycle = { id: number; name: string; min_level: number; requirement: string }

export default function Inscription() {
  const [supabase] = useState(() => createClient())
  const router = useRouter()

  const [diplomas, setDiplomas] = useState<Diploma[]>([])
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [diplomaId, setDiplomaId] = useState('')
  const [cycleId, setCycleId] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoye, setEnvoye] = useState(false)
  const [chargement, setChargement] = useState(false)

  useEffect(() => {
    const charger = async () => {
      const [d, c] = await Promise.all([
        supabase.from('diplomas').select('*').order('level'),
        supabase.from('cycles').select('*').order('min_level'),
      ])
      if (d.error || c.error) {
        setErreur('Impossible de charger les diplômes : ' + (d.error?.message ?? c.error?.message))
        return
      }
      setDiplomas(d.data ?? [])
      setCycles(c.data ?? [])
    }
    charger()
  }, [supabase])

  const diplome = diplomas.find((d) => String(d.id) === diplomaId)
  const cyclesPossibles = diplome ? cycles.filter((c) => diplome.level >= c.min_level) : []

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')

    if (password.length < 8) {
      setErreur('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }

    setChargement(true)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${location.origin}/auth/callback`,
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          diploma_id: diplomaId,
          cycle_id: cycleId,
        },
      },
    })
    setChargement(false)

    if (error) {
      if (error.message.toLowerCase().includes('already')) setErreur('Cet email est déjà utilisé.')
      else if (error.message.includes('Database error')) setErreur('Inscription refusée : vérifiez votre diplôme et votre cycle.')
      else setErreur(error.message)
      return
    }

    if (data.session) {
      router.push('/')
      router.refresh()
    } else {
      setEnvoye(true)
    }
  }

  if (envoye) {
    return (
      <AuthShell
        accueilTitre="Presque terminé !"
        accueilTexte="Un dernier clic sur le lien reçu par email et votre compte sera actif."
        titre="Vérifiez votre email"
      >
        <p className="text-center text-sm">
          Un lien de confirmation a été envoyé à <strong>{email}</strong>. Cliquez dessus pour activer votre compte.
        </p>
        <p className="mt-5 text-center text-sm">
          <Link href="/login" className="font-bold text-primary underline">Aller à la connexion</Link>
        </p>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      accueilTitre="Bienvenue !"
      accueilTexte="Créez votre compte une seule fois et retrouvez tous les cours sur votre profil, sans encombrer votre téléphone."
      titre="Créer mon compte"
    >
      <form onSubmit={soumettre} className="flex flex-col gap-3">
        <input className={champ} placeholder="Nom complet" required
          value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <input className={champ} placeholder="Téléphone" type="tel" required
          value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className={champ} placeholder="Email" type="email" required
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={champ} placeholder="Mot de passe (8 caractères min.)" type="password"
          required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />

        <select className={champ} required value={diplomaId}
          onChange={(e) => { setDiplomaId(e.target.value); setCycleId('') }}>
          <option value="">Mon diplôme le plus élevé</option>
          {diplomas.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>

        <select className={champ} required value={cycleId} disabled={!diplomaId}
          onChange={(e) => setCycleId(e.target.value)}>
          <option value="">{diplomaId ? 'Mon cycle' : "Choisissez d'abord un diplôme"}</option>
          {cyclesPossibles.map((c) => (
            <option key={c.id} value={c.id}>{c.name} ({c.requirement})</option>
          ))}
        </select>

        {erreur && (
          <p className="rounded-xl bg-accent/20 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
        )}

        <button type="submit" disabled={chargement} className={boutonPrincipal}>
          {chargement ? 'Création...' : "S'INSCRIRE"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm">
        Déjà un compte ?{' '}
        <Link href="/login" className="font-bold text-primary underline">Se connecter</Link>
      </p>
    </AuthShell>
  )
}