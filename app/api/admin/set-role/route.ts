import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { lireAcces } from '@/lib/profil'

export async function POST(request: Request) {
  const supabase = await createClient()
  const acces = await lireAcces(supabase)
  if (!acces) return NextResponse.json({ error: 'Non connecté' }, { status: 401 })
  if (acces.profil.role !== 'admin') {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  const { userId, valeur } = await request.json()
  if (!userId || typeof valeur !== 'string') {
    return NextResponse.json({ error: 'Demande invalide' }, { status: 400 })
  }
  if (userId === acces.user.id) {
    return NextResponse.json({ error: 'Vous ne pouvez pas modifier votre propre rôle.' }, { status: 400 })
  }

  let changement: { role: string; custom_role_id: number | null }
  if (valeur === 'student') {
    changement = { role: 'student', custom_role_id: null }
  } else if (valeur === 'admin') {
    changement = { role: 'admin', custom_role_id: null }
  } else if (/^role:\d+$/.test(valeur)) {
    const id = Number(valeur.slice(5))
    const { data: r } = await supabase.from('roles').select('id').eq('id', id).maybeSingle()
    if (!r) return NextResponse.json({ error: 'Rôle introuvable' }, { status: 400 })
    changement = { role: 'student', custom_role_id: id }
  } else {
    return NextResponse.json({ error: 'Demande invalide' }, { status: 400 })
  }

  // Fait avec la session de l'admin : le journal d'audit garde son nom
  const { data, error } = await supabase
    .from('profiles')
    .update(changement)
    .eq('id', userId)
    .select('id')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data?.length) return NextResponse.json({ error: 'Compte introuvable' }, { status: 404 })

  return NextResponse.json({ ok: true })
}