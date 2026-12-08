'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export type CoursAdmin = {
  id: number
  title: string
  deleted_at: string | null
  subjects: { name: string } | null
}

export default function ListeCoursAdmin({ cours }: { cours: CoursAdmin[] }) {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [erreur, setErreur] = useState('')

  const changer = async (id: number, supprimer: boolean) => {
    setErreur('')
    const { error } = await supabase
      .from('courses')
      .update({ deleted_at: supprimer ? new Date().toISOString() : null })
      .eq('id', id)
    if (error) setErreur(error.message)
    else router.refresh()
  }

  const actifs = cours.filter((c) => !c.deleted_at)
  const corbeille = cours.filter((c) => c.deleted_at)

  const ligne = (c: CoursAdmin, supprime: boolean) => (
    <li
      key={c.id}
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-white p-3"
    >
      <div className="min-w-0">
        <p className="truncate font-medium">{c.title}</p>
        <p className="text-xs text-gray-500">{c.subjects?.name ?? 'Sans matière'}</p>
      </div>
      <div className="flex gap-2">
        <a
          href={`/cours/${c.id}`}
          target="_blank"
          className="rounded-lg border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
        >
          Voir
        </a>
        <button
          onClick={() => changer(c.id, !supprime)}
          className={`rounded-lg px-3 py-1 text-sm font-semibold text-white ${
            supprime ? 'bg-primary hover:bg-primary-dark' : 'bg-accent hover:bg-accent-dark'
          }`}
        >
          {supprime ? 'Restaurer' : 'Corbeille'}
        </button>
      </div>
    </li>
  )

  return (
    <div className="flex flex-col gap-6">
      {erreur && (
        <p className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
      )}

      <section>
        <h2 className="mb-2 text-lg font-bold text-primary">Cours en ligne ({actifs.length})</h2>
        {actifs.length ? (
          <ul className="flex flex-col gap-2">{actifs.map((c) => ligne(c, false))}</ul>
        ) : (
          <p className="text-gray-500">Aucun cours. Ajoutez le premier ci-dessus.</p>
        )}
      </section>

      {corbeille.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-bold text-accent-dark">Corbeille ({corbeille.length})</h2>
          <ul className="flex flex-col gap-2 opacity-80">{corbeille.map((c) => ligne(c, true))}</ul>
        </section>
      )}
    </div>
  )
}