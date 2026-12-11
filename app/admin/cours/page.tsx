import { exigerPermission } from '@/lib/admin'
import Coque from '@/components/Coque'
import FormCours from '@/components/FormCours'
import ListeCoursAdmin, { type CoursAdmin } from '@/components/ListeCoursAdmin'

export default async function AdminCours() {
  const { supabase } = await exigerPermission('manage_courses')

  const [{ data: matieres }, { data: cours }] = await Promise.all([
    supabase.from('subjects').select('id, name').order('name'),
    supabase
      .from('courses')
      .select('id, title, description, subject_id, file_path, deleted_at, subjects(name)')
      .order('created_at', { ascending: false }),
  ])

  return (
    <Coque>
      <main className="mx-auto flex max-w-4xl flex-col gap-4 p-4">
        <h1 className="text-xl font-bold text-primary">Gérer les cours</h1>
        <FormCours matieres={matieres ?? []} />
        <ListeCoursAdmin
          cours={(cours ?? []) as unknown as CoursAdmin[]}
          matieres={matieres ?? []}
        />
      </main>
    </Coque>
  )
}