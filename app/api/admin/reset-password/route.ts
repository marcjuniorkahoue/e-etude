import { NextResponse } from 'next/server'
import { randomInt } from 'crypto'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { lireAcces } from '@/lib/profil'

function genererMotDePasse() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  return Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join('')
}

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
    .select('role, custom_role_id')
    .eq('id', userId)
    .single()
  if (!cible) return NextResponse.json({ error: 'Compte introuvable' }, { status: 404 })

  // Hors administrateur : uniquement les élèves sans rôle particulier
  if (profil.role !== 'admin' && (cible.role !== 'student' || cible.custom_role_id)) {
    return NextResponse.json(
      { error: 'Vous ne pouvez agir que sur les comptes élèves sans rôle particulier.' },
      { status: 403 }
    )
  }

  const motDePasse = genererMotDePasse()
  const { error } = await admin.auth.admin.updateUserById(userId, { password: motDePasse })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await admin.from('profiles').update({ must_change_password: true }).eq('id', userId)
  await admin.from('audit_logs').insert({
    actor_id: user.id,
    actor_name: profil.full_name,
    action: 'PASSWORD_RESET',
    table_name: 'profiles',
    record_id: userId,
  })

  return NextResponse.json({ password: motDePasse })
}