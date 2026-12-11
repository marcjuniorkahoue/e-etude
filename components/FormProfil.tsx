'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const champ =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40'

export default function FormProfil({
  userId,
  nomInitial,
  telInitial,
}: {
  userId: string
  nomInitial: string
  telInitial: string
}) {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [nom, setNom] = useState(nomInitial)
  const [tel, setTel] = useState(telInitial)
  const [erreur, setErreur] = useState('')
  const [succes, setSucces] = useState('')
  const [chargement, setChargement] = useState(false)

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setSucces('')
    setChargement(true)
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: nom.trim(), phone: tel.trim() })
      .eq('id', userId)
    setChargement(false)
    if (error) {
      setErreur(error.message)
      return
    }
    setSucces('Profil mis à jour.')
    router.refresh()
  }

  return (
    <form onSubmit={enregistrer} className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold text-primary">Mes informations</h2>
      <input className={champ} placeholder="Nom complet" required minLength={2} value={nom}
        onChange={(e) => setNom(e.target.value)} />
      <input className={champ} placeholder="Téléphone" type="tel" required value={tel}
        onChange={(e) => setTel(e.target.value)} />

      {erreur && <p className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>}
      {succes && <p className="rounded-lg bg-logo-green/20 px-3 py-2 text-sm text-primary">{succes}</p>}

      <button type="submit" disabled={chargement}
        className="rounded-lg bg-primary px-4 py-2 font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60">
        {chargement ? 'Enregistrement...' : 'Enregistrer'}
      </button>
    </form>
  )
}

export function FormMotDePasse({ email }: { email: string }) {
  const [supabase] = useState(() => createClient())
  const [actuel, setActuel] = useState('')
  const [nouveau, setNouveau] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [erreur, setErreur] = useState('')
  const [succes, setSucces] = useState('')
  const [chargement, setChargement] = useState(false)

  const changer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setSucces('')
    if (nouveau.length < 8) {
      setErreur('Le nouveau mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (nouveau !== confirmation) {
      setErreur('Les deux mots de passe ne correspondent pas.')
      return
    }

    setChargement(true)
    // On vérifie d'abord le mot de passe actuel
    const { error: errActuel } = await supabase.auth.signInWithPassword({ email, password: actuel })
    if (errActuel) {
      setChargement(false)
      setErreur('Le mot de passe actuel est incorrect.')
      return
    }
    const { error } = await supabase.auth.updateUser({ password: nouveau })
    setChargement(false)
    if (error) {
      setErreur(error.message)
      return
    }
    setSucces('Mot de passe modifié.')
    setActuel('')
    setNouveau('')
    setConfirmation('')
  }

  return (
    <form onSubmit={changer} className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold text-primary">Changer mon mot de passe</h2>
      <input className={champ} type="password" required placeholder="Mot de passe actuel"
        value={actuel} onChange={(e) => setActuel(e.target.value)} />
      <input className={champ} type="password" required minLength={8} placeholder="Nouveau mot de passe"
        value={nouveau} onChange={(e) => setNouveau(e.target.value)} />
      <input className={champ} type="password" required minLength={8} placeholder="Confirmer le nouveau mot de passe"
        value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />

      {erreur && <p className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>}
      {succes && <p className="rounded-lg bg-logo-green/20 px-3 py-2 text-sm text-primary">{succes}</p>}

      <button type="submit" disabled={chargement}
        className="rounded-lg bg-primary px-4 py-2 font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60">
        {chargement ? 'Modification...' : 'Changer le mot de passe'}
      </button>
    </form>
  )
}