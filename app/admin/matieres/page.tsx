import { exigerAdmin } from '@/lib/admin'
import Coque from '@/components/Coque'
import ListeMatieres, { type MatiereAdmin } from '@/components/ListeMatieres'

export default async function AdminMatieres() {
  const { supabase, profil } = await exigerAdmin()

  const { data } = await supabase
    .from('subjects')
    .select('id, name, courses(count)')
    .order('name')

  return (
    <Coque nom={profil?.full_name} role="admin">
      <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
        <h1 className="text-xl font-bold text-primary">Matières</h1>
        <ListeMatieres matieres={(data ?? []) as MatiereAdmin[]} />
      </main>
    </Coque>
  )
}