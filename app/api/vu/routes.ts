import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non connecté' }, { status: 401 })

  const { type } = await request.json()
  const colonne =
    type === 'annonces' ? 'announcements_seen_at' : type === 'cours' ? 'courses_seen_at' : null
  if (!colonne) return NextResponse.json({ error: 'Demande invalide' }, { status: 400 })

  const { error } = await supabase
    .from('user_seen')
    .upsert({ user_id: user.id, [colonne]: new Date().toISOString() }, { onConflict: 'user_id' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Ce qui reste à voir : sert au chiffre sur l'icône
  const { data: vu } = await supabase
    .from('user_seen')
    .select('announcements_seen_at, courses_seen_at')
    .eq('user_id', user.id)
    .maybeSingle()

  let restant = 0
  if (vu) {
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
    restant = (a.count ?? 0) + (c.count ?? 0)
  }

  return NextResponse.json({ ok: true, restant })
}