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
  const [cycleIds, setCycleIds] = useState<string[]>([])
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

  // Bac+2 et Bac+3 : tous les cycles accessibles sont obligatoires.
  // Baccalauréat : un seul cycle. Master : au moins un, jusqu'à trois.
  const tousObligatoires = !!diplome && diplome.level >= 2 && diplome.level <= 4
  const minimum = tousObligatoires ? cyclesPossibles.length : 1

  const choisirDiplome = (id: string) => {
    setDiplomaId(id)
    const d = diplomas.find((x) => String(x.id) === id)
    const possibles = d ? cycles.filter((c) => d.level >= c.min_level) : []
    const obligatoires = !!d && d.level >= 2 && d.level <= 4
    // Cycles cochés d'office quand le choix est imposé
    setCycleIds(
      obligatoires || possibles.length === 1 ? possibles.map((c) => String(c.id)) : []
    )
  }

  const basculerCycle = (id: string) => {
    if (tousObligatoires) return
    setCycleIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')

    if (password.length < 8) {
      setErreur('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (cycleIds.length < minimum) {
      setErreur(
        minimum > 1
          ? `Avec ce diplôme, vous devez suivre les ${minimum} cycles.`
          : 'Choisissez au moins un cycle.'
      )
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
          cycle_ids: cycleIds.join(','),
        },
      },
    })
    setChargement(false)

    if (error) {
      if (error.message.toLowerCase().includes('already')) setErreur('Cet email est déjà utilisé.')
      else if (error.message.includes('Database error')) setErreur('Inscription refusée : vérifiez votre diplôme et vos cycles.')
      else setErreur(error.message)
      return
    }

    // Confirmation d'email exigée : pas de session tant que le lien n'est pas cliqué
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
          Un lien de confirmation a été envoyé à <strong>{email}</strong>. Vous ne pourrez vous
          connecter qu'après avoir cliqué dessus. Pensez à regarder dans vos courriers indésirables.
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
          onChange={(e) => choisirDiplome(e.target.value)}>
          <option value="">Mon diplôme le plus élevé</option>
          {diplomas.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>

        <fieldset className="rounded-2xl border border-white/70 bg-white/50 p-3">
          <legend className="px-2 text-sm font-semibold text-primary">Mes cycles</legend>

          {!diplomaId ? (
            <p className="text-sm text-gray-600">Choisissez d'abord un diplôme.</p>
          ) : (
            <>
              <p className="mb-2 text-xs text-gray-600">
                {tousObligatoires
                  ? `Avec ce diplôme, vous suivez les ${cyclesPossibles.length} cycles.`
                  : cyclesPossibles.length > 1
                  ? 'Cochez un ou plusieurs cycles.'
                  : 'Un seul cycle est accessible avec ce diplôme.'}
              </p>
              <div className="flex flex-col gap-2">
                {cyclesPossibles.map((c) => {
                  const id = String(c.id)
                  const coche = cycleIds.includes(id)
                  return (
                    <label
                      key={c.id}
                      className={`flex items-start gap-3 rounded-xl border px-3 py-2 text-sm transition ${
                        tousObligatoires ? 'cursor-default' : 'cursor-pointer'
                      } ${
                        coche
                          ? 'border-primary bg-logo-green/20'
                          : 'border-gray-300 bg-white/70 hover:bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={coche}
                        disabled={tousObligatoires}
                        onChange={() => basculerCycle(id)}
                        className="mt-0.5 h-4 w-4 accent-primary"
                      />
                      <span>
                        <span className="font-semibold">{c.name}</span>
                        <span className="block text-xs text-gray-600">{c.requirement}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </>
          )}
        </fieldset>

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