import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { lireAcces } from '@/lib/profil'

export async function POST(request: Request) {
  const supabase = await createClient()
  const acces = await lireAcces(supabase)
  if (!acces) return NextResponse.json({ error: 'Non connecté' }, { status: 401 })
  const { user, profil } = acces

  if (!profil.permissions.includes('manage_users')) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  const { userId } = await request.json()
  if (!userId || userId === user.id) {
    return NextResponse.json({ error: 'Utilisateur invalide' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { data: cible } = await admin
    .from('profiles')
    .select('full_name, email, role, custom_role_id')
    .eq('id', userId)
    .single()

  if (!cible) return NextResponse.json({ error: 'Compte introuvable' }, { status: 404 })
  if (cible.role === 'admin') {
    return NextResponse.json({ error: 'Impossible de supprimer un compte administrateur.' }, { status: 403 })
  }
  if (profil.role !== 'admin' && cible.custom_role_id) {
    return NextResponse.json(
      { error: 'Vous ne pouvez agir que sur les comptes élèves sans rôle particulier.' },
      { status: 403 }
    )
  }

  const { error } = await admin.auth.admin.deleteUser(userId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await admin.from('audit_logs').insert({
    actor_id: user.id,
    actor_name: profil.full_name,
    action: 'DELETE',
    table_name: 'profiles',
    record_id: userId,
    old_data: cible,
  })

  return NextResponse.json({ ok: true })
}