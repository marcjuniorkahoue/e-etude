import Link from 'next/link'
import { exigerAdmin } from '@/lib/admin'
import Coque from '@/components/Coque'
import NavAdmin from '@/components/NavAdmin'

type Entree = {
  id: number
  actor_name: string | null
  action: string
  table_name: string
  record_id: string | null
  old_data: Record<string, unknown> | null
  new_data: Record<string, unknown> | null
  created_at: string
}

const ACTIONS: Record<string, { label: string; style: string }> = {
  INSERT: { label: 'Ajout', style: 'bg-logo-green/25 text-primary' },
  UPDATE: { label: 'Modification', style: 'bg-gray-200 text-gray-800' },
  DELETE: { label: 'Suppression', style: 'bg-accent/30 text-accent-dark' },
  SOFT_DELETE: { label: 'Mise à la corbeille', style: 'bg-accent/30 text-accent-dark' },
  RESTORE: { label: 'Restauration', style: 'bg-logo-green/25 text-primary' },
  PASSWORD_RESET: { label: 'Réinit. mot de passe', style: 'bg-amber-100 text-amber-800' },
}

const TABLES: Record<string, string> = {
  courses: 'Cours',
  subjects: 'Matières',
  announcements: 'Annonces',
  profiles: 'Profils',
  forum_messages: 'Forum',
}

function nomElement(e: Entree) {
  const d = e.new_data ?? e.old_data
  const nom = d?.title ?? d?.name ?? d?.full_name
  return typeof nom === 'string' ? nom : (e.record_id ?? '')
}

export default async function Audit({
  searchParams,
}: {
  searchParams: Promise<{ table?: string }>
}) {
  const { table } = await searchParams
  const { supabase, profil } = await exigerAdmin()

  let requete = supabase
    .from('audit_logs')
    .select('id, actor_name, action, table_name, record_id, old_data, new_data, created_at')
    .order('created_at', { ascending: false })
    .limit(100)
  if (table && TABLES[table]) requete = requete.eq('table_name', table)

  const { data } = await requete
  const entrees = (data ?? []) as Entree[]

  const filtres = [{ cle: '', label: 'Tout' }, ...Object.entries(TABLES).map(([cle, label]) => ({ cle, label }))]

  return (
    <Coque nom={profil?.full_name} role="admin">
      <main className="mx-auto max-w-5xl p-4">
        <h1 className="mb-3 text-xl font-bold text-primary">Espace admin</h1>
        <NavAdmin actif="audit" />

        <div className="mb-4 flex flex-wrap gap-2">
          {filtres.map((f) => {
            const actif = (table ?? '') === f.cle
            return (
              <Link
                key={f.cle}
                href={f.cle ? `/admin/audit?table=${f.cle}` : '/admin/audit'}
                className={`rounded-lg border px-3 py-1 text-sm transition ${
                  actif
                    ? 'border-primary bg-primary text-white'
                    : 'border-gray-300 bg-white hover:bg-gray-100'
                }`}
              >
                {f.label}
              </Link>
            )
          })}
        </div>

        <p className="mb-2 text-sm text-gray-600">{entrees.length} dernière(s) action(s)</p>

        {entrees.length === 0 ? (
          <p className="text-gray-500">Aucune action enregistrée.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-logo-green/15">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Auteur</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Élément</th>
                </tr>
              </thead>
              <tbody>
                {entrees.map((e) => {
                  const a = ACTIONS[e.action] ?? { label: e.action, style: 'bg-gray-200 text-gray-800' }
                  return (
                    <tr key={e.id} className="border-t border-gray-100 align-top">
                      <td className="whitespace-nowrap p-3">
                        {new Date(e.created_at).toLocaleString('fr-FR', {
                          timeZone: 'Africa/Abidjan',
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="p-3">{e.actor_name ?? <span className="text-gray-400">Système</span>}</td>
                      <td className="p-3">
                        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${a.style}`}>
                          {a.label}
                        </span>
                      </td>
                      <td className="p-3">{TABLES[e.table_name] ?? e.table_name}</td>
                      <td className="max-w-xs p-3">
                        <p className="truncate font-medium">{nomElement(e)}</p>
                        {(e.old_data || e.new_data) && (
                          <details className="mt-1">
                            <summary className="cursor-pointer text-xs text-primary underline">Détails</summary>
                            <pre className="mt-1 max-h-48 overflow-auto rounded bg-gray-50 p-2 text-[11px]">
                              {JSON.stringify({ avant: e.old_data, après: e.new_data }, null, 2)}
                            </pre>
                          </details>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </Coque>
  )
}