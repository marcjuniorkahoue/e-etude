'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Logo from '@/components/Logo'
import BoutonDeconnexion from '@/components/BoutonDeconnexion'
import { APP_NOM } from '@/lib/config'

export default function Coque({
  nom,
  role,
  children,
}: {
  nom: string | null | undefined
  role?: string
  children: React.ReactNode
}) {
  const [ouvert, setOuvert] = useState(false)
  const pathname = usePathname()

  const liens = [
    { href: '/', label: 'Accueil', icone: '🏠' },
    { href: '/#annonces', label: 'Annonces', icone: '📢' },
    { href: '/#cours', label: 'Cours', icone: '📚' },
    { href: '/forum', label: 'Forum', icone: '💬' },
    ...(role === 'admin' ? [{ href: '/admin', label: 'Admin', icone: '⚙️' }] : []),
  ]

  return (
    <div className="flex h-dvh">
      {/* Fond assombri (mobile) */}
      {ouvert && (
        <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setOuvert(false)} />
      )}

      {/* Menu vertical */}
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
          {liens.map((l) => {
            const actif = !l.href.includes('#') && pathname === l.href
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
              </Link>
            )
          })}
        </nav>

        <div className="flex flex-col gap-3 border-t border-gray-100 p-4">
          <p className="truncate text-sm text-gray-600">👤 {nom}</p>
          <BoutonDeconnexion />
        </div>
      </aside>

      {/* Contenu */}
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
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}