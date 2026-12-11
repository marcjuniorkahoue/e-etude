import type { SupabaseClient } from '@supabase/supabase-js'
import { PERMISSIONS } from '@/lib/roles'

export type Donnees = Record<string, unknown>

export type Entree = {
  id: number
  actor_name: string | null
  action: string
  table_name: string
  record_id: string | null
  old_data: Donnees | null
  new_data: Donnees | null
  created_at: string
}

export type Noms = {
  matieres: Record<string, string>
  diplomes: Record<string, string>
  cycles: Record<string, string>
  roles: Record<string, string>
  personnes: Record<string, string>
}

export type Ligne = { label: string; valeur?: string; avant?: string; apres?: string }

export const LIBELLES_ACTIONS: Record<string, string> = {
  INSERT: 'Ajout',
  UPDATE: 'Modification',
  DELETE: 'Suppression',
  SOFT_DELETE: 'Mise à la corbeille',
  RESTORE: 'Restauration',
  PASSWORD_RESET: 'Réinit. mot de passe',
}

export const TABLES: Record<string, string> = {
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

export function nomElement(e: Entree, noms: Noms): string {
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

export function details(e: Entree, noms: Noms): { titre: string; lignes: Ligne[] } | null {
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

type Reference = { id: number | string; name: string }
const carte = (lignes: Reference[] | null) =>
  Object.fromEntries((lignes ?? []).map((l) => [String(l.id), l.name]))

// Charge les noms (matières, diplômes, cycles, rôles, personnes) cités dans les entrées
export async function chargerNoms(supabase: SupabaseClient, entrees: Entree[]): Promise<Noms> {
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

  return {
    matieres: carte(matieres.data),
    diplomes: carte(diplomes.data),
    cycles: carte(cycles.data),
    roles: carte(roles.data),
    personnes: Object.fromEntries(
      (personnes.data ?? []).map((p) => [String(p.id), p.full_name ?? 'Sans nom'])
    ),
  }
}