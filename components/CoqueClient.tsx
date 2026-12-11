'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Logo from '@/components/Logo'
import BoutonDeconnexion from '@/components/BoutonDeconnexion'
import BoutonInstaller from '@/components/BoutonInstaller'
import BoutonNotifications from '@/components/BoutonNotifications'
import { APP_NOM } from '@/lib/config'
import { libelleRole } from '@/lib/roles'

type Lien = { href: string; label: string; icone: string }
type LienGestion = Lien & { perm?: string; admin?: boolean }

const liensEleve: Lien[] = [
  { href: '/', label: 'Accueil', icone: '🏠' },
  { href: '/annonces', label: 'Annonces', icone: '📢' },
  { href: '/cours', label: 'Cours', icone: '📚' },
  { href: '/forum', label: 'Forum', icone: '💬' },
  { href: '/profil', label: 'Mon profil', icone: '🙍' },
]

const liensGestion: LienGestion[] = [
  { href: '/admin', label: 'Élèves', icone: '👥', perm: 'manage_users' },
  { href: '/admin/roles', label: 'Rôles et droits', icone: '🔑', admin: true },
  { href: '/admin/cours', label: 'Gérer les cours', icone: '🗂️', perm: 'manage_courses' },
  { href: '/admin/annonces', label: 'Gérer les annonces', icone: '📣', perm: 'manage_announcements' },
  { href: '/admin/matieres', label: 'Matières', icone: '🏷️', perm: 'manage_subjects' },
  { href: '/admin/audit', label: "Journal d'audit", icone: '🧾', perm: 'view_audit' },
]

export default function CoqueClient({
  nom,
  role,
  nomRole,
  permissions,
  nouveaux,
  children,
}: {
  nom: string | null | undefined
  role?: string
  nomRole?: string | null
  permissions: string[]
  nouveaux: { annonces: number; cours: number }
  children: React.ReactNode
}) {
  const [ouvert, setOuvert] = useState(false)
  const pathname = usePathname()

  const gestion = liensGestion.filter((l) =>
    l.admin ? role === 'admin' : permissions.includes(l.perm ?? '')
  )

  const item = (l: Lien) => {
    const actif = pathname === l.href
    const n = l.href === '/annonces' ? nouveaux.annonces : l.href === '/cours' ? nouveaux.cours : 0
    return (
      <Link
        key={l.href}
        href={l.href}
        onClick={() => setOuvert(false)}
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
          actif ? 'bg-primary text-white' : 'text-texte hover:bg-logo-green/20'
        }`}
      >
        <span className="text-lg">{l.icone}</span>
        {l.label}
        {n > 0 && !actif && (
          <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
            {n > 99 ? '99+' : n}
          </span>
        )}
      </Link>
    )
  }

  return (
    <div className="flex h-dvh">
      {ouvert && (
        <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setOuvert(false)} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform md:static md:translate-x-0 ${
          ouvert ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col items-center gap-2 border-b border-gray-100 bg-linear-to-b from-logo-green/25 to-white p-5 text-center">
          <Logo size={72} />
          <p className="font-bold leading-tight text-primary">{APP_NOM}</p>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {liensEleve.map(item)}

          {gestion.length > 0 && (
            <>
              <p className="mt-4 border-t border-gray-100 px-3 pb-1 pt-3 text-xs font-semibold text-gray-500">
                {role === 'admin' ? 'Administration' : 'Gestion'}
              </p>
              {gestion.map(item)}
            </>
          )}
        </nav>

        <div className="flex flex-col gap-3 border-t border-gray-100 p-4">
          <BoutonNotifications />
          <BoutonInstaller />
          <div className="min-w-0">
            <p className="truncate text-sm text-gray-600">👤 {nom}</p>
            <p className="text-xs font-semibold text-primary">{libelleRole(role, nomRole)}</p>
          </div>
          <BoutonDeconnexion />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-3 border-b border-gray-200 bg-white p-3 md:hidden">
          <button
            onClick={() => setOuvert(true)}
            aria-label="Ouvrir le menu"
            className="rounded-lg border border-primary px-3 py-1.5 text-lg leading-none text-primary"
          >
            ☰
          </button>
          <span className="truncate font-bold text-primary">{APP_NOM}</span>
        </div>

        <div className="relative min-h-0 flex-1">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage: "url('/logo.png')",
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center',
              backgroundSize: 'auto 65%',
            }}
          />
          <div className="absolute inset-0 overflow-y-auto">{children}</div>
        </div>
      </div>
    </div>
  )
}