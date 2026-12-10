import { cache } from 'react'
import { redirect } from 'next/navigation'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { TOUTES_PERMISSIONS } from '@/lib/roles'

export type Profil = {
  full_name: string | null
  role: string
  nomRole: string | null
  permissions: string[]
  must_change_password: boolean
}

// Lit l'utilisateur connecté, son rôle et ses droits
export async function lireAcces(supabase: SupabaseClient) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('profiles')
    .select('full_name, role, must_change_password, roles(name, permissions)')
    .eq('id', user.id)
    .single()

  const r = (Array.isArray(data?.roles) ? data?.roles[0] : data?.roles) as
    | { name: string; permissions: string[] }
    | null
    | undefined
  const role: string = data?.role ?? 'student'

  const profil: Profil = {
    full_name: data?.full_name ?? null,
    role,
    nomRole: role === 'admin' ? null : (r?.name ?? null),
    permissions: role === 'admin' ? TOUTES_PERMISSIONS : (r?.permissions ?? []),
    must_change_password: data?.must_change_password ?? false,
  }
  return { supabase, user, profil }
}

// Une seule lecture par requête, même si la page et le menu l'appellent
export const chargerAcces = cache(async () => {
  const supabase = await createClient()
  return lireAcces(supabase)
})

export async function exigerProfil() {
  const acces = await chargerAcces()
  if (!acces) redirect('/login')
  if (acces.profil.must_change_password) redirect('/changer-mot-de-passe')
  return acces
}