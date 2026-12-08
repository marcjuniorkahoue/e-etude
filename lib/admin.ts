import { redirect } from 'next/navigation'
import { exigerProfil } from '@/lib/profil'

export async function exigerAdmin() {
  const contexte = await exigerProfil()
  if (contexte.profil?.role !== 'admin') redirect('/')
  return contexte
}