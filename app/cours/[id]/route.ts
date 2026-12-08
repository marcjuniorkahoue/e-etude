import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const download = new URL(request.url).searchParams.get('download') === '1'

  const supabase = await createClient()
  const { data: cours } = await supabase
    .from('courses')
    .select('file_path')
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (!cours) {
    return NextResponse.json({ error: 'Cours introuvable' }, { status: 404 })
  }

  const { data, error } = await supabase.storage
    .from('courses')
    .createSignedUrl(cours.file_path, 300, download ? { download: true } : undefined)

  if (error || !data) {
    return NextResponse.json({ error: 'Fichier introuvable' }, { status: 404 })
  }
  return NextResponse.redirect(data.signedUrl)
}