import Link from 'next/link'
import { exigerProfil } from '@/lib/profil'
import { chargerNouveautes } from '@/lib/nouveautes'
import Coque from '@/components/Coque'
import MarquerVu from '@/components/MarquerVu'

type Cours = {
  id: number
  title: string
  description: string | null
  created_at: string
  subjects: { name: string } | null
}

export default async function PageCours({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const { supabase } = await exigerProfil()
  const nv = await chargerNouveautes()
  const limite = nv.coursVusLe ? new Date(nv.coursVusLe) : null

  const terme = (q ?? '').trim().replace(/[%_,()]/g, ' ')

  let requete = supabase
    .from('courses')
    .select('id, title, description, created_at, subjects(name)')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
  if (terme) requete = requete.ilike('title', `%${terme}%`)

  const { data } = await requete
  const cours = (data ?? []) as unknown as Cours[]

  const groupes = new Map<string, Cours[]>()
  for (const c of cours) {
    const matiere = c.subjects?.name ?? 'Autres'
    groupes.set(matiere, [...(groupes.get(matiere) ?? []), c])
  }

  return (
    <Coque>
      <MarquerVu type="cours" />

      <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
        <h1 className="text-xl font-bold text-primary">Cours</h1>

        <form method="get" className="flex gap-2">
          <input
            name="q"
            defaultValue={q ?? ''}
            placeholder="Rechercher un cours..."
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40"
          />
          <button
            type="submit"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark"
          >
            Rechercher
          </button>
          {terme && (
            <Link
              href="/cours"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-100"
            >
              Effacer
            </Link>
          )}
        </form>

        {groupes.size === 0 && (
          <p className="text-gray-500">
            {terme
              ? 'Aucun cours ne correspond à votre recherche.'
              : 'Aucun cours disponible pour le moment.'}
          </p>
        )}

        <div className="flex flex-col gap-6">
          {[...groupes.entries()].map(([matiere, liste]) => (
            <section key={matiere}>
              <h2 className="mb-2 border-b-2 border-logo-green pb-1 font-semibold">
                {matiere} ({liste.length})
              </h2>
              <ul className="flex flex-col gap-2">
                {liste.map((c) => {
                  const nouveau = limite !== null && new Date(c.created_at) > limite
                  return (
                    <li
                      key={c.id}
                      className="flex flex-col gap-3 rounded-xl bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">
                          {c.title}
                          {nouveau && (
                            <span className="ml-2 rounded-full bg-accent px-2 py-0.5 align-middle text-[10px] font-bold text-white">
                              Nouveau
                            </span>
                          )}
                        </p>
                        {c.description && <p className="text-sm text-gray-600">{c.description}</p>}
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <a
                          href={`/cours/${c.id}`}
                          target="_blank"
                          className="flex-1 rounded-lg bg-primary px-3 py-1.5 text-center text-sm font-semibold text-white transition hover:bg-primary-dark sm:flex-none"
                        >
                          Ouvrir
                        </a>
                        <a
                          href={`/cours/${c.id}?download=1`}
                          className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-center text-sm transition hover:bg-gray-100 sm:flex-none"
                        >
                          Télécharger
                        </a>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </Coque>
  )
}