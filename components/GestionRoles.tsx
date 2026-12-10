'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { PERMISSIONS } from '@/lib/roles'

export type RoleAdmin = {
  id: number
  name: string
  description: string | null
  permissions: string[]
  profiles: { count: number }[]
}

const champ =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40'

export default function GestionRoles({ roles }: { roles: RoleAdmin[] }) {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [editId, setEditId] = useState<number | 'nouveau' | null>(null)
  const [nom, setNom] = useState('')
  const [description, setDescription] = useState('')
  const [perms, setPerms] = useState<string[]>([])
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const ouvrir = (r?: RoleAdmin) => {
    setErreur('')
    setEditId(r ? r.id : 'nouveau')
    setNom(r?.name ?? '')
    setDescription(r?.description ?? '')
    setPerms(r?.permissions ?? [])
  }

  const basculer = (cle: string) =>
    setPerms((prev) => (prev.includes(cle) ? prev.filter((x) => x !== cle) : [...prev, cle]))

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    if (perms.length === 0) {
      setErreur('Cochez au moins un droit.')
      return
    }

    setChargement(true)
    const valeurs = {
      name: nom.trim(),
      description: description.trim() || null,
      permissions: perms,
    }
    const { error } =
      editId === 'nouveau'
        ? await supabase.from('roles').insert(valeurs)
        : await supabase.from('roles').update(valeurs).eq('id', editId!)
    setChargement(false)

    if (error) {
      setErreur(error.code === '23505' ? 'Un rôle porte déjà ce nom.' : error.message)
      return
    }
    setEditId(null)
    router.refresh()
  }

  const supprimer = async (r: RoleAdmin) => {
    const nb = r.profiles?.[0]?.count ?? 0
    const avertissement = nb > 0
      ? `\n\n${nb} compte(s) perdront les droits de ce rôle et redeviendront de simples élèves.`
      : ''
    if (!confirm(`Supprimer le rôle « ${r.name} » ?${avertissement}`)) return

    setErreur('')
    const { error } = await supabase.from('roles').delete().eq('id', r.id)
    if (error) setErreur(error.message)
    else router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      {editId === null ? (
        <button
          onClick={() => ouvrir()}
          className="self-start rounded-lg bg-primary px-4 py-2 font-semibold text-white transition hover:bg-primary-dark"
        >
          + Créer un rôle
        </button>
      ) : (
        <form onSubmit={enregistrer} className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-bold text-primary">
            {editId === 'nouveau' ? 'Nouveau rôle' : 'Modifier le rôle'}
          </h2>

          <input className={champ} placeholder="Nom du rôle (ex. Responsable des cours)" required
            minLength={2} maxLength={40} value={nom} onChange={(e) => setNom(e.target.value)} />
          <input className={champ} placeholder="Description (facultatif)"
            value={description} onChange={(e) => setDescription(e.target.value)} />

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold text-primary">Droits accordés</legend>
            {PERMISSIONS.map((p) => {
              const coche = perms.includes(p.cle)
              return (
                <label
                  key={p.cle}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 text-sm transition ${
                    coche ? 'border-primary bg-logo-green/20' : 'border-gray-300 bg-white hover:bg-gray-50'
                  }`}
                >
                  <input type="checkbox" checked={coche} onChange={() => basculer(p.cle)}
                    className="mt-0.5 h-4 w-4 accent-primary" />
                  <span>
                    <span className="font-semibold">{p.label}</span>
                    <span className="block text-xs text-gray-600">{p.description}</span>
                  </span>
                </label>
              )
            })}
          </fieldset>

          {erreur && (
            <p className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
          )}

          <div className="flex gap-2">
            <button type="submit" disabled={chargement}
              className="rounded-lg bg-primary px-4 py-2 font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60">
              {chargement ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button type="button" onClick={() => setEditId(null)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100">
              Annuler
            </button>
          </div>
        </form>
      )}

      {editId === null && erreur && (
        <p className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
      )}

      <section>
        <h2 className="mb-2 text-lg font-bold text-primary">Rôles créés ({roles.length})</h2>
        {roles.length === 0 ? (
          <p className="text-gray-500">Aucun rôle. Créez le premier avec le bouton ci-dessus.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {roles.map((r) => {
              const nb = r.profiles?.[0]?.count ?? 0
              return (
                <li key={r.id} className="rounded-xl border-l-4 border-logo-green bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold">{r.name}</h3>
                      {r.description && <p className="text-sm text-gray-600">{r.description}</p>}
                      <p className="mt-1 text-xs text-gray-500">{nb} compte(s)</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => ouvrir(r)}
                        className="rounded-lg border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100">
                        Modifier
                      </button>
                      <button onClick={() => supprimer(r)}
                        className="rounded-lg bg-accent px-3 py-1 text-sm font-semibold text-white hover:bg-accent-dark">
                        Supprimer
                      </button>
                    </div>
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {PERMISSIONS.filter((p) => r.permissions.includes(p.cle)).map((p) => (
                      <li key={p.cle} className="rounded-full bg-logo-green/20 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        {p.label}
                      </li>
                    ))}
                  </ul>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}