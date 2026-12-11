'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export type CoursAdmin = {
  id: number
  title: string
  description: string | null
  subject_id: number | null
  file_path: string
  deleted_at: string | null
  subjects: { name: string } | null
}

export type MatiereOption = { id: number; name: string }

const champ =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40'

function nettoyer(nom: string) {
  return nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
}

export default function ListeCoursAdmin({
  cours,
  matieres,
}: {
  cours: CoursAdmin[]
  matieres: MatiereOption[]
}) {
  const [supabase] = useState(() => createClient())
  const router = useRouter()
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [titre, setTitre] = useState('')
  const [description, setDescription] = useState('')
  const [matiereId, setMatiereId] = useState('')
  const [fichier, setFichier] = useState<File | null>(null)

  const changerEtat = async (id: number, supprimer: boolean) => {
    setErreur('')
    const { error } = await supabase
      .from('courses')
      .update({ deleted_at: supprimer ? new Date().toISOString() : null })
      .eq('id', id)
    if (error) setErreur(error.message)
    else router.refresh()
  }

  const modifier = (c: CoursAdmin) => {
    setErreur('')
    setEditId(c.id)
    setTitre(c.title)
    setDescription(c.description ?? '')
    setMatiereId(c.subject_id ? String(c.subject_id) : '')
    setFichier(null)
  }

  const enregistrer = async (c: CoursAdmin) => {
    setErreur('')
    if (fichier && fichier.size > 50 * 1024 * 1024) {
      setErreur('Fichier trop lourd (50 Mo maximum).')
      return
    }

    setChargement(true)
    let chemin = c.file_path
    if (fichier) {
      chemin = `${Date.now()}-${nettoyer(fichier.name)}`
      const { error: errUpload } = await supabase.storage
        .from('courses')
        .upload(chemin, fichier, { contentType: fichier.type || undefined })
      if (errUpload) {
        setChargement(false)
        setErreur("Envoi du fichier impossible : " + errUpload.message)
        return
      }
    }

    const { error } = await supabase
      .from('courses')
      .update({
        title: titre.trim(),
        description: description.trim() || null,
        subject_id: matiereId ? Number(matiereId) : null,
        file_path: chemin,
        ...(fichier ? { file_type: fichier.type || null } : {}),
      })
      .eq('id', c.id)

    if (error) {
      if (fichier) await supabase.storage.from('courses').remove([chemin])
      setChargement(false)
      setErreur(error.message)
      return
    }

    // L'ancien fichier n'est plus utile
    if (fichier) await supabase.storage.from('courses').remove([c.file_path])

    setChargement(false)
    setEditId(null)
    router.refresh()
  }

  const supprimerDefinitivement = async (c: CoursAdmin) => {
    if (
      !confirm(
        `Supprimer définitivement « ${c.title} » ?\n\nLe cours et son fichier seront effacés. Cette action est irréversible.`
      )
    )
      return
    setErreur('')
    const { error } = await supabase.from('courses').delete().eq('id', c.id)
    if (error) {
      setErreur(error.message)
      return
    }
    await supabase.storage.from('courses').remove([c.file_path])
    router.refresh()
  }

  const actifs = cours.filter((c) => !c.deleted_at)
  const corbeille = cours.filter((c) => c.deleted_at)

  const ligne = (c: CoursAdmin, supprime: boolean) => (
    <li key={c.id} className="rounded-lg border border-gray-100 bg-white p-3">
      {editId === c.id ? (
        <div className="flex flex-col gap-2">
          <input className={champ} value={titre} onChange={(e) => setTitre(e.target.value)} />
          <textarea className={champ} rows={2} placeholder="Description (facultatif)"
            value={description} onChange={(e) => setDescription(e.target.value)} />
          <select className={champ} value={matiereId} onChange={(e) => setMatiereId(e.target.value)}>
            <option value="">Sans matière</option>
            {matieres.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs text-gray-600">
              Remplacer le fichier (laissez vide pour garder l'actuel)
            </span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.txt"
              onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
              className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-logo-green/20 file:px-3 file:py-2 file:font-semibold file:text-primary"
            />
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => enregistrer(c)}
              disabled={chargement || !titre.trim()}
              className="rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
            >
              {chargement ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button
              onClick={() => setEditId(null)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100"
            >
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-medium">{c.title}</p>
            <p className="text-xs text-gray-500">{c.subjects?.name ?? 'Sans matière'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`/cours/${c.id}`}
              target="_blank"
              className="rounded-lg border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
            >
              Voir
            </a>
            <button
              onClick={() => modifier(c)}
              className="rounded-lg border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
            >
              Modifier
            </button>
            <button
              onClick={() => changerEtat(c.id, !supprime)}
              className={`rounded-lg px-3 py-1 text-sm font-semibold text-white ${
                supprime ? 'bg-primary hover:bg-primary-dark' : 'bg-accent hover:bg-accent-dark'
              }`}
            >
              {supprime ? 'Restaurer' : 'Corbeille'}
            </button>
            {supprime && (
              <button
                onClick={() => supprimerDefinitivement(c)}
                className="rounded-lg border border-accent-dark px-3 py-1 text-sm font-semibold text-accent-dark hover:bg-accent-dark hover:text-white"
              >
                Supprimer définitivement
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  )

  return (
    <div className="flex flex-col gap-6">
      {erreur && (
        <p className="rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
      )}

      <section>
        <h2 className="mb-2 text-lg font-bold text-primary">Cours en ligne ({actifs.length})</h2>
        {actifs.length ? (
          <ul className="flex flex-col gap-2">{actifs.map((c) => ligne(c, false))}</ul>
        ) : (
          <p className="text-gray-500">Aucun cours. Ajoutez le premier ci-dessus.</p>
        )}
      </section>

      {corbeille.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-bold text-accent-dark">Corbeille ({corbeille.length})</h2>
          <ul className="flex flex-col gap-2 opacity-90">{corbeille.map((c) => ligne(c, true))}</ul>
        </section>
      )}
    </div>
  )
}