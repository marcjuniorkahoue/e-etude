import { exigerPermission } from '@/lib/admin'
import { libelleRole } from '@/lib/roles'
import Coque from '@/components/Coque'
import BoutonReinitialiser from '@/components/BoutonReinitialiser'
import BoutonSupprimerCompte from '@/components/BoutonSupprimerCompte'
import SelecteurRole from '@/components/SelecteurRole'
import ModifierEleve, { type CycleOption, type DiplomeOption } from '@/components/ModifierEleve'

type Eleve = {
  id: string
  full_name: string | null
  email: string | null
  phone: string | null
  role: string
  custom_role_id: number | null
  diploma_id: number | null
  created_at: string
  diplomas: { name: string } | null
  roles: { name: string } | null
  profile_cycles: { cycle_id: number; cycles: { name: string } | null }[]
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
  const { supabase, user, profil } = await exigerPermission('manage_users')
  const estAdmin = profil.role === 'admin'

  const [{ data }, { data: stats }, { data: roles }, { data: diplomes }, { data: cycles }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select(
          'id, full_name, email, phone, role, custom_role_id, diploma_id, created_at, diplomas(name), roles(name), profile_cycles(cycle_id, cycles(name))'
        )
        .order('created_at', { ascending: false }),
      supabase.rpc('admin_stats'),
      supabase.from('roles').select('id, name').order('name'),
      supabase.from('diplomas').select('id, name, level').order('level'),
      supabase.from('cycles').select('id, name, min_level, requirement').order('min_level'),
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
    <Coque>
      <main className="mx-auto max-w-6xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-primary">Élèves et rôles</h1>
          <a
            href="/api/admin/export-eleves"
            className="rounded-lg border border-primary px-3 py-1.5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white"
          >
            ⬇️ Exporter en Excel
          </a>
        </div>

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
            Inscrits par cycle : {s.by_cycle.map((c) => `${c.cycle} (${c.count})`).join(', ')}
          </p>
        )}

        <h2 className="mb-2 text-lg font-bold text-primary">Comptes ({eleves.length})</h2>
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-logo-green/15">
              <tr>
                <th className="p-3">Nom</th>
                <th className="p-3">Email</th>
                <th className="p-3">Téléphone</th>
                <th className="p-3">Diplôme</th>
                <th className="p-3">Cycles</th>
                <th className="p-3">Rôle</th>
                <th className="p-3">Mot de passe</th>
                <th className="p-3">Compte</th>
              </tr>
            </thead>
            <tbody>
              {eleves.map((e) => {
                const nom = e.full_name ?? e.email ?? ''
                const nomsCycles = e.profile_cycles
                  .map((p) => p.cycles?.name)
                  .filter(Boolean)
                  .join(', ')
                const moiMeme = e.id === user.id
                const peutAgir = estAdmin || (e.role === 'student' && !e.custom_role_id)
                const valeurRole =
                  e.role === 'admin' ? 'admin' : e.custom_role_id ? `role:${e.custom_role_id}` : 'student'

                return (
                  <tr key={e.id} className="border-t border-gray-100 align-top">
                    <td className="p-3 font-medium">{e.full_name}</td>
                    <td className="p-3">{e.email}</td>
                    <td className="p-3">{e.phone}</td>
                    <td className="p-3">{e.diplomas?.name}</td>
                    <td className="p-3">{nomsCycles}</td>
                    <td className="p-3">
                      {estAdmin && !moiMeme ? (
                        <SelecteurRole userId={e.id} valeur={valeurRole} roles={roles ?? []} nom={nom} />
                      ) : (
                        <span className="rounded bg-logo-green/20 px-2 py-1 text-xs font-semibold text-primary">
                          {libelleRole(e.role, e.roles?.name)}
                          {moiMeme && ' (vous)'}
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      {!moiMeme && peutAgir && <BoutonReinitialiser userId={e.id} nom={nom} />}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col items-start gap-2">
                        {estAdmin && (
                          <ModifierEleve
                            userId={e.id}
                            nom={nom}
                            telephone={e.phone ?? ''}
                            diplomaId={e.diploma_id}
                            cycleIds={e.profile_cycles.map((p) => p.cycle_id)}
                            diplomes={(diplomes ?? []) as DiplomeOption[]}
                            cycles={(cycles ?? []) as CycleOption[]}
                          />
                        )}
                        {!moiMeme && e.role !== 'admin' && peutAgir && (
                          <BoutonSupprimerCompte userId={e.id} nom={nom} />
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </main>
    </Coque>
  )
}