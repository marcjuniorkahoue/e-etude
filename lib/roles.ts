export const PERMISSIONS = [
  { cle: 'manage_courses', label: 'Ajouter et gérer les cours', description: 'Envoyer des fichiers, mettre à la corbeille, restaurer' },
  { cle: 'manage_announcements', label: 'Publier et gérer les annonces', description: 'Créer, modifier, supprimer, avec pièce jointe' },
  { cle: 'manage_subjects', label: 'Gérer les matières', description: 'Créer, renommer, supprimer' },
  { cle: 'moderate_forum', label: 'Modérer le forum', description: 'Supprimer des messages' },
  { cle: 'view_audit', label: "Voir le journal d'audit", description: 'Consulter les actions effectuées (lecture seule)' },
  { cle: 'manage_users', label: 'Gérer les élèves', description: 'Voir la liste, réinitialiser les mots de passe, supprimer des comptes élèves' },
] as const

export type Permission = (typeof PERMISSIONS)[number]['cle']

export const TOUTES_PERMISSIONS: string[] = PERMISSIONS.map((p) => p.cle)

export function libelleRole(role?: string | null, nomRole?: string | null) {
  if (role === 'admin') return 'Administrateur'
  return nomRole ?? 'Élève'
}