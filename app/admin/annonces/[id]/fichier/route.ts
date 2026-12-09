import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const download = new URL(request.url).searchParams.get('download') === '1'

  const supabase = await createClient()
  const { data: annonce } = await supabase
    .from('announcements')
    .select('file_path, file_name')
    .eq('id', id)
    .single()

  if (!annonce?.file_path) {
    return NextResponse.json({ error: 'Fichier introuvable' }, { status: 404 })
  }

  const { data, error } = await supabase.storage
    .from('courses')
    .createSignedUrl(
      annonce.file_path,
      300,
      download ? { download: annonce.file_name ?? true } : undefined
    )

  if (error || !data) {
    return NextResponse.json({ error: 'Fichier introuvable' }, { status: 404 })
  }
  return NextResponse.redirect(data.signedUrl)
}