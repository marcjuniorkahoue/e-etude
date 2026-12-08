import Link from 'next/link'

const onglets = [
  { href: '/admin', label: 'Élèves', cle: 'eleves' },
  { href: '/admin/cours', label: 'Cours', cle: 'cours' },
  { href: '/admin/annonces', label: 'Annonces', cle: 'annonces' },
  { href: '/admin/audit', label: "Journal d'audit", cle: 'audit' },
] as const

export default function NavAdmin({
  actif,
}: {
  actif: 'eleves' | 'cours' | 'annonces' | 'audit'
}) {
  return (
    <nav className="mb-4 flex flex-wrap gap-2">
      {onglets.map((o) => (
        <Link
          key={o.cle}
          href={o.href}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
            o.cle === actif
              ? 'bg-primary text-white'
              : 'bg-logo-green/15 text-primary hover:bg-logo-green/30'
          }`}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  )
}