import { NextResponse } from 'next/server'
import { setVapidDetails, sendNotification } from 'web-push'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { lireAcces } from '@/lib/profil'

export async function POST(request: Request) {
  const supabase = await createClient()
  const acces = await lireAcces(supabase)
  if (!acces) return NextResponse.json({ error: 'Non connecté' }, { status: 401 })
  if (!acces.profil.permissions.includes('manage_announcements')) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  const { id } = await request.json()
  const { data: annonce } = await supabase
    .from('announcements')
    .select('id, title, content')
    .eq('id', id)
    .maybeSingle()
  if (!annonce) return NextResponse.json({ error: 'Annonce introuvable' }, { status: 404 })

  const publique = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privee = process.env.VAPID_PRIVATE_KEY
  if (!publique || !privee) return NextResponse.json({ envoyes: 0, raison: 'non configuré' })

  setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:contact@example.com', publique, privee)

  const admin = createAdminClient()
  const { data: abonnements } = await admin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')

  const texte = String(annonce.content ?? '')
  const charge = JSON.stringify({
    title: annonce.title,
    body: texte.length > 120 ? texte.slice(0, 120) + '…' : texte,
    url: '/annonces',
  })

  let envoyes = 0
  const expires: number[] = []
  await Promise.allSettled(
    (abonnements ?? []).map(async (a) => {
      try {
        await sendNotification(
          { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
          charge
        )
        envoyes++
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) expires.push(a.id)
      }
    })
  )

  // Abonnements périmés (application désinstallée) : nettoyage
  if (expires.length) await admin.from('push_subscriptions').delete().in('id', expires)

  return NextResponse.json({ envoyes })
}