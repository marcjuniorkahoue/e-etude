import Link from 'next/link'
import { exigerPermission } from '@/lib/admin'
import {
  LIBELLES_ACTIONS,
  TABLES,
  chargerNoms,
  details,
  nomElement,
  type Entree,
} from '@/lib/audit'
import Coque from '@/components/Coque'

const STYLES_ACTIONS: Record<string, string> = {
  INSERT: 'bg-logo-green/25 text-primary',
  UPDATE: 'bg-gray-200 text-gray-800',
  DELETE: 'bg-accent/30 text-accent-dark',
  SOFT_DELETE: 'bg-accent/30 text-accent-dark',
  RESTORE: 'bg-logo-green/25 text-primary',
  PASSWORD_RESET: 'bg-amber-100 text-amber-800',
}
const STYLE_DEFAUT = 'bg-gray-200 text-gray-800'

export default async function Audit({
  searchParams,
}: {
  searchParams: Promise<{ table?: string }>
}) {
  const { table } = await searchParams
  const { supabase } = await exigerPermission('view_audit')

  let requete = supabase
    .from('audit_logs')
    .select('id, actor_name, action, table_name, record_id, old_data, new_data, created_at')
    .order('created_at', { ascending: false })
    .limit(100)
  if (table && TABLES[table]) requete = requete.eq('table_name', table)

  const { data } = await requete
  const entrees = (data ?? []) as Entree[]
  const noms = await chargerNoms(supabase, entrees)

  const filtres = [
    { cle: '', label: 'Tout' },
    ...Object.entries(TABLES).map(([cle, label]) => ({ cle, label })),
  ]
  const lienPdf =
    table && TABLES[table]
      ? `/api/admin/export-audit?table=${table}`
      : '/api/admin/export-audit'

  return (
    <Coque>
      <main className="mx-auto max-w-5xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-primary">Journal d'audit</h1>
          <a
            href={lienPdf}
            className="rounded-lg border border-primary px-3 py-1.5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white"
          >
            📄 Exporter en PDF
          </a>
        </div>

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

        <p className="mb-2 text-sm text-gray-600">
          {entrees.length} dernière(s) action(s). Le PDF reprend le filtre choisi, jusqu'à 500 actions.
        </p>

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
                  const d = details(e, noms)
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
                      <td className="p-3">
                        {e.actor_name ?? <span className="text-gray-400">Système</span>}
                      </td>
                      <td className="p-3">
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-semibold ${
                            STYLES_ACTIONS[e.action] ?? STYLE_DEFAUT
                          }`}
                        >
                          {LIBELLES_ACTIONS[e.action] ?? e.action}
                        </span>
                      </td>
                      <td className="p-3">{TABLES[e.table_name] ?? e.table_name}</td>
                      <td className="max-w-sm p-3">
                        <p className="truncate font-medium">{nomElement(e, noms)}</p>
                        {d && (
                          <details className="mt-1">
                            <summary className="cursor-pointer text-xs text-primary underline">
                              Voir les détails
                            </summary>
                            <div className="mt-2 rounded-lg bg-gray-50 p-3 text-xs">
                              <p className="mb-2 font-semibold text-gray-700">{d.titre}</p>
                              {d.lignes.length === 0 ? (
                                <p className="text-gray-500">Aucun changement visible.</p>
                              ) : (
                                <dl className="flex flex-col gap-2">
                                  {d.lignes.map((l) => (
                                    <div key={l.label}>
                                      <dt className="font-semibold text-gray-600">{l.label}</dt>
                                      <dd className="whitespace-pre-line break-words">
                                        {l.valeur !== undefined ? (
                                          l.valeur
                                        ) : (
                                          <>
                                            <span className="text-gray-500 line-through">
                                              {l.avant}
                                            </span>
                                            {' → '}
                                            <span className="font-semibold text-primary">
                                              {l.apres}
                                            </span>
                                          </>
                                        )}
                                      </dd>
                                    </div>
                                  ))}
                                </dl>
                              )}
                            </div>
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