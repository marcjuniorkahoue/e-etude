import { exigerProfil } from '@/lib/profil'
import Coque from '@/components/Coque'
import RafraichirAnnonces from '@/components/RafraichirAnnonces'

type Cours = {
  id: number
  title: string
  description: string | null
  subjects: { name: string } | null
}

export default async function Accueil() {
  const { supabase, profil } = await exigerProfil()

  const [{ data: annonces }, { data: cours }] = await Promise.all([
    supabase
      .from('announcements')
      .select('id, title, content, created_at, file_path, file_name')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('courses')
      .select('id, title, description, subjects(name)')
      .is('deleted_at', null)
      .order('created_at', { ascending: false }),
  ])

  const groupes = new Map<string, Cours[]>()
  for (const c of (cours ?? []) as unknown as Cours[]) {
    const matiere = c.subjects?.name ?? 'Autres'
    groupes.set(matiere, [...(groupes.get(matiere) ?? []), c])
  }

  return (
    <Coque nom={profil?.full_name} role={profil?.role}>
      <RafraichirAnnonces />

      <main className="mx-auto flex max-w-3xl flex-col gap-8 p-4">
        <section id="annonces" className="scroll-mt-4">
          <h2 className="mb-3 text-xl font-bold text-primary">Annonces</h2>
          {annonces?.length ? (
            <div className="flex flex-col gap-3">
              {annonces.map((a) => (
                <article
                  key={a.id}
                  className="rounded-xl border-l-4 border-accent bg-white p-4 shadow-sm"
                >
                  <h3 className="font-semibold">{a.title}</h3>
                  <p className="mt-1 whitespace-pre-line break-words text-sm">{a.content}</p>

                  {a.file_path && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="min-w-0 truncate text-sm text-gray-700">
                        📎 {a.file_name ?? 'Pièce jointe'}
                      </span>
                      <a
                        href={`/annonces/${a.id}/fichier`}
                        target="_blank"
                        className="rounded-lg bg-primary px-3 py-1 text-sm font-semibold text-white transition hover:bg-primary-dark"
                      >
                        Ouvrir
                      </a>
                      <a
                        href={`/annonces/${a.id}/fichier?download=1`}
                        className="rounded-lg border border-gray-300 px-3 py-1 text-sm transition hover:bg-gray-100"
                      >
                        Télécharger
                      </a>
                    </div>
                  )}

                  <p className="mt-2 text-xs text-gray-500" suppressHydrationWarning>
                    {new Date(a.created_at).toLocaleDateString('fr-FR', {
                      timeZone: 'Africa/Abidjan',
                    })}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">Aucune annonce pour le moment.</p>
          )}
        </section>

        <section id="cours" className="scroll-mt-4">
          <h2 className="mb-3 text-xl font-bold text-primary">Cours</h2>
          {groupes.size === 0 && (
            <p className="text-gray-500">Aucun cours disponible pour le moment.</p>
          )}
          <div className="flex flex-col gap-6">
            {[...groupes.entries()].map(([matiere, liste]) => (
              <div key={matiere}>
                <h3 className="mb-2 border-b-2 border-logo-green pb-1 font-semibold">{matiere}</h3>
                <ul className="flex flex-col gap-2">
                  {liste.map((c) => (
                    <li
                      key={c.id}
                      className="flex flex-col gap-3 rounded-xl bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">{c.title}</p>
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
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
    </Coque>
  )
}