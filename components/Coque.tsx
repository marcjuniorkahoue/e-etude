import { chargerAcces } from '@/lib/profil'
import CoqueClient from '@/components/CoqueClient'

export default async function Coque({
  children,
}: {
  nom?: string | null
  role?: string
  children: React.ReactNode
}) {
  const acces = await chargerAcces()

  return (
    <CoqueClient
      nom={acces?.profil.full_name}
      role={acces?.profil.role}
      nomRole={acces?.profil.nomRole}
      permissions={acces?.profil.permissions ?? []}
    >
      {children}
    </CoqueClient>
  )
}