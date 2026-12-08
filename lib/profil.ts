import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function exigerProfil() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profil } = await supabase
    .from('profiles')
    .select('full_name, role, must_change_password')
    .eq('id', user.id)
    .single()

  // Mot de passe temporaire : changement obligatoire (page créée au lot 5)
  if (profil?.must_change_password) redirect('/changer-mot-de-passe')

  return { supabase, user, profil }
}