import Logo from '@/components/Logo'
import { APP_NOM } from '@/lib/config'

export const champ =
  'w-full rounded-full border border-white/70 bg-white/70 px-4 py-2.5 text-sm outline-none placeholder:text-gray-500 focus:border-primary focus:ring-2 focus:ring-logo-green/40'

export const boutonPrincipal =
  'w-full rounded-full bg-linear-to-r from-primary to-logo-green px-4 py-2.5 font-semibold text-white shadow-md transition hover:brightness-110 disabled:opacity-60'

export default function AuthShell({
  accueilTitre,
  accueilTexte,
  titre,
  children,
}: {
  accueilTitre: string
  accueilTexte: string
  titre: string
  children: React.ReactNode
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-linear-to-br from-logo-green/50 via-fond to-accent/40 p-3 sm:p-6">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-logo-green/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-accent/40 blur-3xl" />

      <div className="relative w-full max-w-4xl rounded-3xl border border-white/60 bg-white/30 p-3 shadow-xl backdrop-blur-xl sm:p-6">
        <div className="flex flex-col md:flex-row">
          {/* Panneau gauche : logo et bienvenue */}
          <section className="relative flex flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl bg-linear-to-br from-primary via-logo-green to-accent px-6 py-8 text-center text-white shadow-lg md:w-5/12 md:py-12">
            <div className="rounded-2xl bg-white p-3 shadow-lg ring-4 ring-white/40">
              <Logo size={110} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold drop-shadow sm:text-3xl">{accueilTitre}</h1>
              <p className="mt-2 text-sm text-white/90">{accueilTexte}</p>
            </div>
            <p className="text-xs font-semibold tracking-widest text-white/80">{APP_NOM}</p>
            <p className="text-xs italic text-white/80">Res non verba</p>
          </section>

          {/* Panneau droit : formulaire */}
          <section className="relative z-10 -mt-4 rounded-3xl border border-white/70 bg-white/60 p-5 shadow-lg backdrop-blur-xl sm:p-8 md:-ml-8 md:mt-0 md:w-7/12">
            <h2 className="mb-5 text-center text-2xl font-bold text-primary">{titre}</h2>
            {children}
          </section>
        </div>
      </div>
    </main>
  )
}