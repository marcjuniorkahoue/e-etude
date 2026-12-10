import { redirect } from 'next/navigation'
import { exigerProfil } from '@/lib/profil'
import type { Permission } from '@/lib/roles'

// Pages réservées à l'administrateur (rôles et attribution)
export async function exigerAdmin() {
  const contexte = await exigerProfil()
  if (contexte.profil.role !== 'admin') redirect('/')
  return contexte
}

// Pages ouvertes à toute personne ayant ce droit
export async function exigerPermission(permission: Permission) {
  const contexte = await exigerProfil()
  if (!contexte.profil.permissions.includes(permission)) redirect('/')
  return contexte
}