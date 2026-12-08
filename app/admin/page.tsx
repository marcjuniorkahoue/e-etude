import { exigerAdmin } from '@/lib/admin'
import Coque from '@/components/Coque'
import NavAdmin from '@/components/NavAdmin'
import BoutonReinitialiser from '@/components/BoutonReinitialiser'

type Eleve = {
  id: string
  full_name: string | null
  email: string | null
  phone: string | null
  role: string
  created_at: string
  diplomas: { name: string } | null
  cycles: { name: string } | null
}

type Stats = {
  total_users: number
  new_this_week: number
  total_courses: number
  deleted_courses: number
  forum_today: number
  by_cycle: { cycle: string; count: number }[]
}

export default async function Admin() {
  const { supabase, user, profil } = await exigerAdmin()

  const [{ data }, { data: stats }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, email, phone, role, created_at, diplomas(name), cycles(name)')
      .order('created_at', { ascending: false }),
    supabase.rpc('admin_stats'),
  ])

  const eleves = (data ?? []) as unknown as Eleve[]
  const s = stats as Stats | null

  const cartes = s
    ? [
        { label: 'Membres', valeur: s.total_users },
        { label: 'Nouveaux (7 jours)', valeur: s.new_this_week },
        { label: 'Cours en ligne', valeur: s.total_courses },
        { label: 'Cours en corbeille', valeur: s.deleted_courses },
        { label: 'Messages du forum (24 h)', valeur: s.forum_today },
      ]
    : []

  return (
    <Coque nom={profil?.full_name} role="admin">
      <main className="mx-auto max-w-5xl p-4">
        <h1 className="mb-3 text-xl font-bold text-primary">Espace admin</h1>
        <NavAdmin actif="eleves" />

        {cartes.length > 0 && (
          <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {cartes.map((c) => (
              <div key={c.label} className="rounded-xl border-t-4 border-logo-green bg-white p-3 shadow-sm">
                <p className="text-2xl font-extrabold text-primary">{c.valeur}</p>
                <p className="text-xs text-gray-600">{c.label}</p>
              </div>
            ))}
          </section>
        )}

        {s && s.by_cycle.length > 0 && (
          <p className="mb-4 text-sm text-gray-700">
            Répartition :{' '}
            {s.by_cycle.map((c) => `${c.cycle} (${c.count})`).join(', ')}
          </p>
        )}

        <h2 className="mb-2 text-lg font-bold text-primary">Élèves ({eleves.length})</h2>
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-logo-green/15">
              <tr>
                <th className="p-3">Nom</th>
                <th className="p-3">Email</th>
                <th className="p-3">Téléphone</th>
                <th className="p-3">Diplôme</th>
                <th className="p-3">Cycle</th>
                <th className="p-3">Mot de passe</th>
              </tr>
            </thead>
            <tbody>
              {eleves.map((e) => (
                <tr key={e.id} className="border-t border-gray-100 align-top">
                  <td className="p-3 font-medium">
                    {e.full_name}
                    {e.role === 'admin' && (
                      <span className="ml-2 rounded bg-accent/20 px-1.5 py-0.5 text-xs text-accent-dark">
                        admin
                      </span>
                    )}
                  </td>
                  <td className="p-3">{e.email}</td>
                  <td className="p-3">{e.phone}</td>
                  <td className="p-3">{e.diplomas?.name}</td>
                  <td className="p-3">{e.cycles?.name}</td>
                  <td className="p-3">
                    {e.id !== user.id && (
                      <BoutonReinitialiser userId={e.id} nom={e.full_name ?? e.email ?? ''} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </Coque>
  )
}