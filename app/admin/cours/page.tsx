import { exigerAdmin } from '@/lib/admin'
import Coque from '@/components/Coque'
import NavAdmin from '@/components/NavAdmin'
import FormCours from '@/components/FormCours'
import ListeCoursAdmin, { type CoursAdmin } from '@/components/ListeCoursAdmin'

export default async function AdminCours() {
  const { supabase, profil } = await exigerAdmin()

  const [{ data: matieres }, { data: cours }] = await Promise.all([
    supabase.from('subjects').select('id, name').order('name'),
    supabase
      .from('courses')
      .select('id, title, deleted_at, subjects(name)')
      .order('created_at', { ascending: false }),
  ])

  return (
    <Coque nom={profil?.full_name} role="admin">
      <main className="mx-auto flex max-w-4xl flex-col gap-4 p-4">
        <h1 className="text-xl font-bold text-primary">Espace admin</h1>
        <NavAdmin actif="cours" />
        <FormCours matieres={matieres ?? []} />
        <ListeCoursAdmin cours={(cours ?? []) as unknown as CoursAdmin[]} />
      </main>
    </Coque>
  )
}