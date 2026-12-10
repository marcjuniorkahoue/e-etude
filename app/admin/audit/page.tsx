import Link from 'next/link'
import { exigerPermission } from '@/lib/admin'
import { PERMISSIONS } from '@/lib/roles'
import Coque from '@/components/Coque'

type Donnees = Record<string, unknown>

type Entree = {
  id: number
  actor_name: string | null
  action: string
  table_name: string
  record_id: string | null
  old_data: Donnees | null
  new_data: Donnees | null
  created_at: string
}

type Noms = {
  matieres: Record<string, string>
  diplomes: Record<string, string>
  cycles: Record<string, string>
  roles: Record<string, string>
  personnes: Record<string, string>
}

type Ligne = { label: string; valeur?: string; avant?: string; apres?: string }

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
  roles: 'Rôles',
  forum_messages: 'Forum',
}

// Champs affichés, avec leur nom en français (les autres sont masqués)
const CHAMPS: Record<string, Record<string, string>> = {
  courses: {
    title: 'Titre',
    description: 'Description',
    subject_id: 'Matière',
    file_type: 'Type de fichier',
    deleted_at: 'Mis à la corbeille le',
    uploaded_by: 'Ajouté par',
  },
  subjects: { name: 'Nom' },
  announcements: {
    title: 'Titre',
    content: 'Message',
    file_name: 'Pièce jointe',
    author_id: 'Publié par',
  },
  profiles: {
    full_name: 'Nom',
    email: 'Email',
    phone: 'Téléphone',
    role: 'Rôle',
    custom_role_id: 'Rôle personnalisé',
    diploma_id: 'Diplôme',
    cycle_id: 'Cycle principal',
    must_change_password: 'Doit changer son mot de passe',
  },
  roles: { name: 'Nom', description: 'Description', permissions: 'Droits' },
  forum_messages: { content: 'Message', user_id: 'Auteur' },
}

const LIBELLES_DROITS: Record<string, string> = Object.fromEntries(
  PERMISSIONS.map((p) => [p.cle, p.label])
)

function formater(cle: string, valeur: unknown, noms: Noms): string {
  if (valeur === null || valeur === undefined || valeur === '') return '—'
  if (typeof valeur === 'boolean') return valeur ? 'Oui' : 'Non'

  if (cle === 'permissions' && Array.isArray(valeur)) {
    return valeur.length
      ? valeur.map((v) => LIBELLES_DROITS[String(v)] ?? String(v)).join(', ')
      : 'Aucun droit'
  }
  if (cle === 'role') return valeur === 'admin' ? 'Administrateur' : 'Élève'

  if (cle.endsWith('_at')) {
    const d = new Date(String(valeur))
    return Number.isNaN(d.getTime())
      ? String(valeur)
      : d.toLocaleString('fr-FR', {
          timeZone: 'Africa/Abidjan',
          day: '2-digit',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
  }

  const id = String(valeur)
  if (cle === 'subject_id') return noms.matieres[id] ?? 'Matière supprimée'
  if (cle === 'diploma_id') return noms.diplomes[id] ?? 'Diplôme supprimé'
  if (cle === 'cycle_id') return noms.cycles[id] ?? 'Cycle supprimé'
  if (cle === 'custom_role_id') return noms.roles[id] ?? 'Rôle supprimé'
  if (['uploaded_by', 'author_id', 'user_id'].includes(cle)) {
    return noms.personnes[id] ?? 'Compte supprimé'
  }

  if (typeof valeur === 'object') return JSON.stringify(valeur)
  return String(valeur)
}

function nomElement(e: Entree, noms: Noms): string {
  const d = e.new_data ?? e.old_data
  if (e.table_name === 'profiles') {
    const nom = d?.full_name
    if (typeof nom === 'string' && nom) return nom
    return (e.record_id && noms.personnes[e.record_id]) || 'Compte supprimé'
  }
  if (e.table_name === 'forum_messages') {
    const texte = typeof d?.content === 'string' ? d.content : ''
    return texte.length > 60 ? texte.slice(0, 60) + '…' : texte || 'Message'
  }
  const nom = d?.title ?? d?.name
  return typeof nom === 'string' ? nom : (e.record_id ?? '')
}

function details(e: Entree, noms: Noms): { titre: string; lignes: Ligne[] } | null {
  if (e.action === 'PASSWORD_RESET') {
    return {
      titre: 'Mot de passe temporaire généré',
      lignes: [{ label: 'Compte concerné', valeur: nomElement(e, noms) }],
    }
  }

  const champs = CHAMPS[e.table_name] ?? {}
  const cles = Object.keys(champs)
  const ancien = e.old_data
  const nouveau = e.new_data

  // Modification : uniquement ce qui a changé
  if (ancien && nouveau) {
    const lignes = cles
      .filter((k) => JSON.stringify(ancien[k]) !== JSON.stringify(nouveau[k]))
      .map((k) => ({
        label: champs[k],
        avant: formater(k, ancien[k], noms),
        apres: formater(k, nouveau[k], noms),
      }))
    return { titre: 'Ce qui a changé', lignes }
  }

  // Ajout ou suppression : les valeurs concernées
  const source = nouveau ?? ancien
  if (!source) return null
  const lignes = cles
    .filter((k) => source[k] !== undefined && source[k] !== null && source[k] !== '')
    .map((k) => ({ label: champs[k], valeur: formater(k, source[k], noms) }))
  return { titre: nouveau ? 'Valeurs enregistrées' : 'Valeurs supprimées', lignes }
}

type Ligne2 = { id: number | string; name: string }
const carte = (lignes: Ligne2[] | null) =>
  Object.fromEntries((lignes ?? []).map((l) => [String(l.id), l.name]))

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

  // Comptes cités dans les données (noms lus dans la vue public_profiles)
  const ids = new Set<string>()
  for (const e of entrees) {
    for (const d of [e.old_data, e.new_data]) {
      if (!d) continue
      for (const k of ['uploaded_by', 'author_id', 'user_id']) {
        const v = d[k]
        if (typeof v === 'string') ids.add(v)
      }
    }
    if (e.table_name === 'profiles' && e.record_id) ids.add(e.record_id)
  }

  const [matieres, diplomes, cycles, roles, personnes] = await Promise.all([
    supabase.from('subjects').select('id, name'),
    supabase.from('diplomas').select('id, name'),
    supabase.from('cycles').select('id, name'),
    supabase.from('roles').select('id, name'),
    ids.size
      ? supabase.from('public_profiles').select('id, full_name').in('id', [...ids])
      : Promise.resolve({ data: [] as { id: string; full_name: string | null }[] }),
  ])

  const noms: Noms = {
    matieres: carte(matieres.data),
    diplomes: carte(diplomes.data),
    cycles: carte(cycles.data),
    roles: carte(roles.data),
    personnes: Object.fromEntries(
      (personnes.data ?? []).map((p) => [String(p.id), p.full_name ?? 'Sans nom'])
    ),
  }

  const filtres = [
    { cle: '', label: 'Tout' },
    ...Object.entries(TABLES).map(([cle, label]) => ({ cle, label })),
  ]

  return (
    <Coque>
      <main className="mx-auto max-w-5xl p-4">
        <h1 className="mb-3 text-xl font-bold text-primary">Journal d'audit</h1>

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
                  const a = ACTIONS[e.action] ?? {
                    label: e.action,
                    style: 'bg-gray-200 text-gray-800',
                  }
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
                        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${a.style}`}>
                          {a.label}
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