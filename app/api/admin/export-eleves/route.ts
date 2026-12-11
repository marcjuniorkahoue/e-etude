import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { lireAcces } from '@/lib/profil'
import { libelleRole } from '@/lib/roles'

type Ligne = {
  full_name: string | null
  email: string | null
  phone: string | null
  role: string
  created_at: string
  diplomas: { name: string } | null
  roles: { name: string } | null
  profile_cycles: { cycles: { name: string } | null }[]
}

// Empêche Excel d'exécuter une cellule qui commencerait par une formule
function cellule(valeur: unknown) {
  let s = valeur === null || valeur === undefined ? '' : String(valeur)
  if (/^[=@\t\r]/.test(s) || /^[+-](?![\d\s().-]+$)/.test(s)) s = "'" + s
  return `"${s.replace(/"/g, '""')}"`
}

export async function GET() {
  const supabase = await createClient()
  const acces = await lireAcces(supabase)
  if (!acces) return NextResponse.json({ error: 'Non connecté' }, { status: 401 })
  if (!acces.profil.permissions.includes('manage_users')) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, email, phone, role, created_at, diplomas(name), roles(name), profile_cycles(cycles(name))')
    .order('full_name')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const lignes = (data ?? []) as unknown as Ligne[]
  const entete = ['Nom', 'Email', 'Téléphone', 'Diplôme', 'Cycles', 'Rôle', 'Inscrit le']
  const corps = lignes.map((p) => [
    p.full_name,
    p.email,
    p.phone,
    p.diplomas?.name,
    p.profile_cycles.map((c) => c.cycles?.name).filter(Boolean).join(', '),
    libelleRole(p.role, p.roles?.name),
    new Date(p.created_at).toLocaleDateString('fr-FR', { timeZone: 'Africa/Abidjan' }),
  ])

  // BOM + point-virgule : Excel en français l'ouvre directement, accents compris
  const csv =
    '\uFEFF' + [entete, ...corps].map((l) => l.map(cellule).join(';')).join('\r\n')
  const date = new Date().toISOString().slice(0, 10)

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="eleves-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  })
}