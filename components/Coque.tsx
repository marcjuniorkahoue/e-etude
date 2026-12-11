import { chargerAcces } from '@/lib/profil'
import { chargerNouveautes } from '@/lib/nouveautes'
import CoqueClient from '@/components/CoqueClient'
import BadgeApp from '@/components/BadgeApp'

export default async function Coque({
  children,
}: {
  nom?: string | null
  role?: string
  children: React.ReactNode
}) {
  const [acces, nv] = await Promise.all([chargerAcces(), chargerNouveautes()])

  return (
    <>
      <BadgeApp total={nv.annonces + nv.cours} />
      <CoqueClient
        nom={acces?.profil.full_name}
        role={acces?.profil.role}
        nomRole={acces?.profil.nomRole}
        permissions={acces?.profil.permissions ?? []}
        nouveaux={{ annonces: nv.annonces, cours: nv.cours }}
      >
        {children}
      </CoqueClient>
    </>
  )
}