import { exigerProfil } from '@/lib/profil'
import Coque from '@/components/Coque'
import ForumChat, { type Message } from '@/components/ForumChat'

export default async function Forum() {
  const { supabase, user, profil } = await exigerProfil()

  // 100 derniers messages, remis dans l'ordre chronologique
  const { data } = await supabase
    .from('forum_messages')
    .select('id, user_id, content, created_at')
    .order('created_at', { ascending: false })
    .limit(100)
  const messages = ((data ?? []) as Message[]).reverse()

  // Noms des auteurs (vue public_profiles : jamais l'email)
  const ids = [...new Set(messages.map((m) => m.user_id))]
  const noms: Record<string, string> = {}
  if (ids.length) {
    const { data: auteurs } = await supabase
      .from('public_profiles')
      .select('id, full_name')
      .in('id', ids)
    auteurs?.forEach((a) => {
      noms[a.id] = a.full_name ?? 'Élève'
    })
  }

  return (
    <Coque nom={profil?.full_name} role={profil?.role}>
      <main className="mx-auto flex h-full w-full max-w-3xl flex-col gap-2 p-3">
        <h1 className="text-xl font-bold text-primary">Forum de discussion</h1>
        <ForumChat
          initial={messages}
          noms={noms}
          moiId={user.id}
          estAdmin={profil?.role === 'admin'}
        />
      </main>
    </Coque>
  )
}