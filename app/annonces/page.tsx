import { exigerProfil } from '@/lib/profil'
import { chargerNouveautes } from '@/lib/nouveautes'
import Coque from '@/components/Coque'
import RafraichirAnnonces from '@/components/RafraichirAnnonces'
import MarquerVu from '@/components/MarquerVu'

export default async function Annonces() {
  const { supabase } = await exigerProfil()
  const nv = await chargerNouveautes()
  const limite = nv.annoncesVuesLe ? new Date(nv.annoncesVuesLe) : null

  const { data: annonces } = await supabase
    .from('announcements')
    .select('id, title, content, created_at, file_path, file_name')
    .order('created_at', { ascending: false })
    .limit(100)

  return (
    <Coque>
      <RafraichirAnnonces />
      <MarquerVu type="annonces" />

      <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
        <h1 className="text-xl font-bold text-primary">Annonces</h1>

        {annonces?.length ? (
          <div className="flex flex-col gap-3">
            {annonces.map((a) => {
              const nouveau = limite !== null && new Date(a.created_at) > limite
              return (
                <article
                  key={a.id}
                  className="rounded-xl border-l-4 border-accent bg-white p-4 shadow-sm"
                >
                  <h2 className="font-semibold">
                    {a.title}
                    {nouveau && (
                      <span className="ml-2 rounded-full bg-accent px-2 py-0.5 align-middle text-[10px] font-bold text-white">
                        Nouveau
                      </span>
                    )}
                  </h2>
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
              )
            })}
          </div>
        ) : (
          <p className="text-gray-500">Aucune annonce pour le moment.</p>
        )}
      </main>
    </Coque>
  )
}