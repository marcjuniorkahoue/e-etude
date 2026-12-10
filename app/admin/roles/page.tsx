import { exigerAdmin } from '@/lib/admin'
import Coque from '@/components/Coque'
import GestionRoles, { type RoleAdmin } from '@/components/GestionRoles'

export default async function AdminRoles() {
  const { supabase } = await exigerAdmin()

  const { data } = await supabase
    .from('roles')
    .select('id, name, description, permissions, profiles(count)')
    .order('name')

  return (
    <Coque>
      <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
        <h1 className="text-xl font-bold text-primary">Rôles et droits</h1>
        <p className="text-sm text-gray-700">
          Créez vos rôles en cochant les droits de chacun, puis attribuez-les aux comptes depuis la
          page « Élèves ». L'administrateur a toujours tous les droits.
        </p>
        <GestionRoles roles={(data ?? []) as RoleAdmin[]} />
      </main>
    </Coque>
  )
}