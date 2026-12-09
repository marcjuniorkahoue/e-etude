'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export type AnnonceAdmin = {
  id: number
  title: string
  content: string
  created_at: string
  file_path: string | null
  file_name: string | null
}

const champ =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40'

export default function ListeAnnoncesAdmin({ annonces }: { annonces: AnnonceAdmin[] }) {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [erreur, setErreur] = useState('')
  const [editId, setEditId] = useState<number | null>(null)
  const [titre, setTitre] = useState('')
  const [contenu, setContenu] = useState('')

  const modifier = (a: AnnonceAdmin) => {
    setEditId(a.id)
    setTitre(a.title)
    setContenu(a.content)
  }

  const enregistrer = async () => {
    setErreur('')
    const { error } = await supabase
      .from('announcements')
      .update({ title: titre.trim(), content: contenu.trim() })
      .eq('id', editId!)
    if (error) {
      setErreur(error.message)
      return
    }
    setEditId(null)
    router.refresh()
  }

  const supprimer = async (a: AnnonceAdmin) => {
    if (!confirm(`Supprimer l'annonce « ${a.title} » ?`)) return
    setErreur('')
    const { error } = await supabase.from('announcements').delete().eq('id', a.id)
    if (error) {
      setErreur(error.message)
      return
    }
    if (a.file_path) await supabase.storage.from('courses').remove([a.file_path])
    router.refresh()
  }

  return (
    <section>
      <h2 className="mb-2 text-lg font-bold text-primary">Annonces publiées ({annonces.length})</h2>

      {erreur && (
        <p className="mb-2 rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
      )}

      {annonces.length === 0 ? (
        <p className="text-gray-500">Aucune annonce. Publiez la première ci-dessus.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {annonces.map((a) => (
            <li key={a.id} className="rounded-xl border-l-4 border-accent bg-white p-4 shadow-sm">
              {editId === a.id ? (
                <div className="flex flex-col gap-2">
                  <input className={champ} value={titre} onChange={(e) => setTitre(e.target.value)} />
                  <textarea className={champ} rows={4} value={contenu}
                    onChange={(e) => setContenu(e.target.value)} />
                  <div className="flex gap-2">
                    <button
                      onClick={enregistrer}
                      disabled={!titre.trim() || !contenu.trim()}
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
                </div>
              ) : (
                <>
                  <h3 className="font-semibold">{a.title}</h3>
                  <p className="mt-1 whitespace-pre-line break-words text-sm">{a.content}</p>

                  {a.file_path && (
                    <a
                      href={`/annonces/${a.id}/fichier`}
                      target="_blank"
                      className="mt-2 inline-block rounded-lg bg-logo-green/20 px-3 py-1 text-sm font-semibold text-primary hover:bg-logo-green/30"
                    >
                      📎 {a.file_name ?? 'Pièce jointe'}
                    </a>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-gray-500" suppressHydrationWarning>
                      {new Date(a.created_at).toLocaleString('fr-FR', {
                        timeZone: 'Africa/Abidjan',
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => modifier(a)}
                        className="rounded-lg border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => supprimer(a)}
                        className="rounded-lg bg-accent px-3 py-1 text-sm font-semibold text-white hover:bg-accent-dark"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}