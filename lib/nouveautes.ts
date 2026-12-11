import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

export type Nouveautes = {
  annoncesVuesLe: string | null
  coursVusLe: string | null
  annonces: number
  cours: number
}

const VIDE: Nouveautes = { annoncesVuesLe: null, coursVusLe: null, annonces: 0, cours: 0 }

// Une seule lecture par requête, même si la page et le menu l'appellent
export const chargerNouveautes = cache(async (): Promise<Nouveautes> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return VIDE

  const { data: vu } = await supabase
    .from('user_seen')
    .select('announcements_seen_at, courses_seen_at')
    .eq('user_id', user.id)
    .maybeSingle()

  // Première visite : on part de maintenant, rien n'est « nouveau »
  if (!vu) {
    const maintenant = new Date().toISOString()
    await supabase
      .from('user_seen')
      .upsert(
        { user_id: user.id, announcements_seen_at: maintenant, courses_seen_at: maintenant },
        { onConflict: 'user_id', ignoreDuplicates: true }
      )
    return { ...VIDE, annoncesVuesLe: maintenant, coursVusLe: maintenant }
  }

  const [a, c] = await Promise.all([
    supabase
      .from('announcements')
      .select('id', { count: 'exact', head: true })
      .gt('created_at', vu.announcements_seen_at),
    supabase
      .from('courses')
      .select('id', { count: 'exact', head: true })
      .is('deleted_at', null)
      .gt('created_at', vu.courses_seen_at),
  ])

  return {
    annoncesVuesLe: vu.announcements_seen_at,
    coursVusLe: vu.courses_seen_at,
    annonces: a.count ?? 0,
    cours: c.count ?? 0,
  }
})