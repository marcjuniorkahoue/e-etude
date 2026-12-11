'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const champ =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40'

function nettoyer(nom: string) {
  return nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
}

export default function FormAnnonce() {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [titre, setTitre] = useState('')
  const [contenu, setContenu] = useState('')
  const [fichier, setFichier] = useState<File | null>(null)
  const [notifier, setNotifier] = useState(true)
  const [cle, setCle] = useState(0)
  const [erreur, setErreur] = useState('')
  const [succes, setSucces] = useState('')
  const [chargement, setChargement] = useState(false)

  const publier = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setSucces('')

    if (fichier && fichier.size > 50 * 1024 * 1024) {
      setErreur('Fichier trop lourd (50 Mo maximum).')
      return
    }

    setChargement(true)

    let chemin: string | null = null
    if (fichier) {
      chemin = `annonces/${Date.now()}-${nettoyer(fichier.name)}`
      const { error: errUpload } = await supabase.storage
        .from('courses')
        .upload(chemin, fichier, { contentType: fichier.type || undefined })
      if (errUpload) {
        setChargement(false)
        setErreur('Envoi du fichier impossible : ' + errUpload.message)
        return
      }
    }

    const { data: creee, error } = await supabase
      .from('announcements')
      .insert({
        title: titre.trim(),
        content: contenu.trim(),
        file_path: chemin,
        file_name: fichier?.name ?? null,
      })
      .select('id')
      .single()

    if (error || !creee) {
      if (chemin) await supabase.storage.from('courses').remove([chemin])
      setChargement(false)
      setErreur(error?.message ?? 'Publication impossible.')
      return
    }

    // Notification sur les téléphones (sans bloquer la publication)
    let info = ''
    if (notifier) {
      try {
        const res = await fetch('/api/annonces/notifier', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: creee.id }),
        })
        const json = await res.json()
        if (res.ok && json.envoyes > 0) {
          info = ` ${json.envoyes} appareil(s) prévenu(s) par notification.`
        }
      } catch {
        // la notification est facultative
      }
    }

    setChargement(false)
    setSucces('Annonce publiée.' + info)
    setTitre('')
    setContenu('')
    setFichier(null)
    setCle((c) => c + 1)
    router.refresh()
  }

  return (
    <form key={cle} onSubmit={publier} className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold text-primary">Publier une annonce</h2>

      <input className={champ} placeholder="Titre" required value={titre}
        onChange={(e) => setTitre(e.target.value)} />

      <textarea className={champ} rows={4} placeholder="Message" required value={contenu}
        onChange={(e) => setContenu(e.target.value)} />

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold text-primary">Pièce jointe (facultatif)</span>
        <input
          type="file"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.txt"
          onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
          className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-logo-green/20 file:px-3 file:py-2 file:font-semibold file:text-primary"
        />
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={notifier} onChange={(e) => setNotifier(e.target.checked)}
          className="h-4 w-4 accent-primary" />
        Prévenir les élèves par notification sur leur téléphone
      </label>

      {erreur && (
        <p className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
      )}
      {succes && (
        <p className="rounded-lg bg-logo-green/20 px-3 py-2 text-sm text-primary">{succes}</p>
      )}

      <button
        type="submit"
        disabled={chargement}
        className="rounded-lg bg-primary px-4 py-2 font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
      >
        {chargement ? 'Publication...' : 'Publier'}
      </button>
    </form>
  )
}