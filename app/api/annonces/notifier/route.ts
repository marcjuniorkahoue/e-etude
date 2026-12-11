import { NextResponse } from 'next/server'
import { setVapidDetails, sendNotification } from 'web-push'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { lireAcces } from '@/lib/profil'

type DateLigne = { created_at: string }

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
    .select('id, user_id, endpoint, p256dh, auth')

  // L'auteur de l'annonce n'est pas prévenu de sa propre annonce
  const cibles = (abonnements ?? []).filter((a) => a.user_id !== acces.user.id)
  if (cibles.length === 0) return NextResponse.json({ envoyes: 0 })

  // Chiffre à afficher sur l'icône de chaque élève
  const ids = [...new Set(cibles.map((a) => a.user_id))]
  const depuis = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString()
  const [{ data: vus }, { data: annoncesRecentes }, { data: coursRecents }] = await Promise.all([
    admin
      .from('user_seen')
      .select('user_id, announcements_seen_at, courses_seen_at')
      .in('user_id', ids),
    admin.from('announcements').select('created_at').gt('created_at', depuis).limit(1000),
    admin
      .from('courses')
      .select('created_at')
      .is('deleted_at', null)
      .gt('created_at', depuis)
      .limit(1000),
  ])

  const vuPar = new Map((vus ?? []).map((v) => [v.user_id as string, v]))
  const compter = (lignes: DateLigne[] | null, depuisLe: string) =>
    (lignes ?? []).filter((l) => new Date(l.created_at) > new Date(depuisLe)).length

  const badgePour = (userId: string) => {
    const vu = vuPar.get(userId)
    if (!vu) return 1
    return Math.max(
      1,
      compter(annoncesRecentes, vu.announcements_seen_at) + compter(coursRecents, vu.courses_seen_at)
    )
  }

  const texte = String(annonce.content ?? '')
  const extrait = texte.length > 120 ? texte.slice(0, 120) + '…' : texte

  let envoyes = 0
  const expires: number[] = []
  await Promise.allSettled(
    cibles.map(async (a) => {
      const charge = JSON.stringify({
        title: annonce.title,
        body: extrait,
        url: '/annonces',
        badge: badgePour(a.user_id),
      })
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