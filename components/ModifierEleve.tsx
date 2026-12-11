'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export type DiplomeOption = { id: number; name: string; level: number }
export type CycleOption = { id: number; name: string; min_level: number; requirement: string }

const champ =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40'

export default function ModifierEleve({
  userId,
  nom,
  telephone,
  diplomaId,
  cycleIds,
  diplomes,
  cycles,
}: {
  userId: string
  nom: string
  telephone: string
  diplomaId: number | null
  cycleIds: number[]
  diplomes: DiplomeOption[]
  cycles: CycleOption[]
}) {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [ouvert, setOuvert] = useState(false)
  const [nomSaisi, setNomSaisi] = useState(nom)
  const [tel, setTel] = useState(telephone)
  const [diplome, setDiplome] = useState('')
  const [choix, setChoix] = useState<string[]>([])
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const d = diplomes.find((x) => String(x.id) === diplome)
  const possibles = d ? cycles.filter((c) => d.level >= c.min_level) : []
  const tousObligatoires = !!d && d.level >= 2 && d.level <= 4
  const minimum = tousObligatoires ? possibles.length : 1

  const ouvrir = () => {
    setNomSaisi(nom)
    setTel(telephone)
    setDiplome(diplomaId ? String(diplomaId) : '')
    setChoix(cycleIds.map(String))
    setErreur('')
    setOuvert(true)
  }

  const choisirDiplome = (id: string) => {
    setDiplome(id)
    const dd = diplomes.find((x) => String(x.id) === id)
    const p = dd ? cycles.filter((c) => dd.level >= c.min_level) : []
    const obligatoires = !!dd && dd.level >= 2 && dd.level <= 4
    setChoix(obligatoires || p.length === 1 ? p.map((c) => String(c.id)) : [])
  }

  const basculer = (id: string) => {
    if (tousObligatoires) return
    setChoix((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    if (!diplome) {
      setErreur('Choisissez un diplôme.')
      return
    }
    if (choix.length < minimum) {
      setErreur(
        minimum > 1
          ? `Avec ce diplôme, les ${minimum} cycles sont obligatoires.`
          : 'Choisissez au moins un cycle.'
      )
      return
    }

    setChargement(true)
    const { error } = await supabase.rpc('admin_update_student', {
      p_user: userId,
      p_diploma: Number(diplome),
      p_cycles: choix.map(Number),
      p_name: nomSaisi.trim(),
      p_phone: tel.trim(),
    })
    setChargement(false)

    if (error) {
      setErreur(error.message)
      return
    }
    setOuvert(false)
    router.refresh()
  }

  return (
    <>
      <button
        onClick={ouvrir}
        className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100"
      >
        Modifier
      </button>

      {ouvert && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOuvert(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={enregistrer}
            className="flex max-h-[90dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
          >
            <h2 className="text-lg font-bold text-primary">Modifier {nom}</h2>

            <input className={champ} placeholder="Nom complet" required value={nomSaisi}
              onChange={(e) => setNomSaisi(e.target.value)} />
            <input className={champ} placeholder="Téléphone" type="tel" value={tel}
              onChange={(e) => setTel(e.target.value)} />

            <select className={champ} required value={diplome}
              onChange={(e) => choisirDiplome(e.target.value)}>
              <option value="">Diplôme le plus élevé</option>
              {diplomes.map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>
              ))}
            </select>

            <fieldset className="rounded-xl border border-gray-200 p-3">
              <legend className="px-2 text-sm font-semibold text-primary">Cycles</legend>
              {!diplome ? (
                <p className="text-sm text-gray-600">Choisissez d'abord un diplôme.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {tousObligatoires && (
                    <p className="text-xs text-gray-600">Avec ce diplôme, tous les cycles accessibles sont obligatoires.</p>
                  )}
                  {possibles.map((c) => {
                    const id = String(c.id)
                    const coche = choix.includes(id)
                    return (
                      <label
                        key={c.id}
                        className={`flex items-start gap-3 rounded-lg border px-3 py-2 text-sm ${
                          coche ? 'border-primary bg-logo-green/20' : 'border-gray-300'
                        } ${tousObligatoires ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <input type="checkbox" checked={coche} disabled={tousObligatoires}
                          onChange={() => basculer(id)} className="mt-0.5 h-4 w-4 accent-primary" />
                        <span>
                          <span className="font-semibold">{c.name}</span>
                          <span className="block text-xs text-gray-600">{c.requirement}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
            </fieldset>

            {erreur && (
              <p className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
            )}

            <div className="flex gap-2">
              <button type="submit" disabled={chargement}
                className="rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark disabled:opacity-60">
                {chargement ? 'Enregistrement...' : 'Enregistrer'}
              </button>
              <button type="button" onClick={() => setOuvert(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100">
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}