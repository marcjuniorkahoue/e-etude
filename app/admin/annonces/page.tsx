import { exigerAdmin } from '@/lib/admin'
import Coque from '@/components/Coque'
import FormAnnonce from '@/components/FormAnnonce'
import ListeAnnoncesAdmin, { type AnnonceAdmin } from '@/components/ListeAnnoncesAdmin'

export default async function AdminAnnonces() {
  const { supabase, profil } = await exigerAdmin()

  const { data } = await supabase
    .from('announcements')
    .select('id, title, content, created_at, file_path, file_name')
    .order('created_at', { ascending: false })

  return (
    <Coque nom={profil?.full_name} role="admin">
      <main className="mx-auto flex max-w-4xl flex-col gap-4 p-4">
        <h1 className="text-xl font-bold text-primary">Annonces</h1>
        <FormAnnonce />
        <ListeAnnoncesAdmin annonces={(data ?? []) as AnnonceAdmin[]} />
      </main>
    </Coque>
  )
}