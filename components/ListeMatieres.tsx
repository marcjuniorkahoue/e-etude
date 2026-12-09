'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export type MatiereAdmin = {
  id: number
  name: string
  courses: { count: number }[]
}

const champ =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40'

function messageErreur(error: { code?: string; message: string }) {
  if (error.code === '23505') return 'Cette matière existe déjà.'
  if (error.code === '23503') {
    return 'Cette matière est utilisée par des cours : déplacez ou supprimez ces cours d\'abord.'
  }
  return error.message
}

export default function ListeMatieres({ matieres }: { matieres: MatiereAdmin[] }) {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [nouvelle, setNouvelle] = useState('')
  const [editId, setEditId] = useState<number | null>(null)
  const [nomEdit, setNomEdit] = useState('')
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  const ajouter = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setChargement(true)
    const { error } = await supabase.from('subjects').insert({ name: nouvelle.trim() })
    setChargement(false)
    if (error) {
      setErreur(messageErreur(error))
      return
    }
    setNouvelle('')
    router.refresh()
  }

  const renommer = async () => {
    setErreur('')
    const { error } = await supabase
      .from('subjects')
      .update({ name: nomEdit.trim() })
      .eq('id', editId!)
    if (error) {
      setErreur(messageErreur(error))
      return
    }
    setEditId(null)
    router.refresh()
  }

  const supprimer = async (m: MatiereAdmin) => {
    if (!confirm(`Supprimer la matière « ${m.name} » ?`)) return
    setErreur('')
    const { error } = await supabase.from('subjects').delete().eq('id', m.id)
    if (error) setErreur(messageErreur(error))
    else router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={ajouter} className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm sm:flex-row">
        <input
          className={champ}
          placeholder="Nom de la nouvelle matière"
          required
          value={nouvelle}
          onChange={(e) => setNouvelle(e.target.value)}
        />
        <button
          type="submit"
          disabled={chargement || !nouvelle.trim()}
          className="rounded-lg bg-primary px-4 py-2 font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
        >
          Ajouter
        </button>
      </form>

      {erreur && (
        <p className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
      )}

      <section>
        <h2 className="mb-2 text-lg font-bold text-primary">Matières ({matieres.length})</h2>
        {matieres.length === 0 ? (
          <p className="text-gray-500">Aucune matière. Ajoutez la première ci-dessus.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {matieres.map((m) => {
              const nb = m.courses?.[0]?.count ?? 0
              return (
                <li
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-white p-3"
                >
                  {editId === m.id ? (
                    <div className="flex w-full flex-wrap gap-2">
                      <input className={`${champ} flex-1`} value={nomEdit}
                        onChange={(e) => setNomEdit(e.target.value)} />
                      <button
                        onClick={renommer}
                        disabled={!nomEdit.trim()}
                        className="rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                      >
                        Enregistrer
                      </button>
                      <button
                        onClick={() => setEditId(null)}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{m.name}</p>
                        <p className="text-xs text-gray-500">
                          {nb} cours
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setEditId(m.id)
                            setNomEdit(m.name)
                          }}
                          className="rounded-lg border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
                        >
                          Renommer
                        </button>
                        <button
                          onClick={() => supprimer(m)}
                          className="rounded-lg bg-accent px-3 py-1 text-sm font-semibold text-white hover:bg-accent-dark"
                        >
                          Supprimer
                        </button>
                      </div>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}