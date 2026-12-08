import { NextResponse } from 'next/server'
import { randomInt } from 'crypto'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

function genererMotDePasse() {
  // Sans caractères ambigus (0/O, 1/l/I)
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  return Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join('')
}

export async function POST(request: Request) {
  // 1. L'appelant est-il connecté et admin ?
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non connecté' }, { status: 401 })

  const { data: moi } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single()
  if (moi?.role !== 'admin') {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  // 2. Quel élève ?
  const { userId } = await request.json()
  if (!userId || userId === user.id) {
    return NextResponse.json({ error: 'Utilisateur invalide' }, { status: 400 })
  }

  // 3. Nouveau mot de passe temporaire (clé secrète, côté serveur)
  const motDePasse = genererMotDePasse()
  const admin = createAdminClient()

  const { error } = await admin.auth.admin.updateUserById(userId, { password: motDePasse })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await admin.from('profiles').update({ must_change_password: true }).eq('id', userId)

  // 4. Journal d'audit
  await admin.from('audit_logs').insert({
    actor_id: user.id,
    actor_name: moi.full_name,
    action: 'PASSWORD_RESET',
    table_name: 'profiles',
    record_id: userId,
  })

  return NextResponse.json({ password: motDePasse })
}