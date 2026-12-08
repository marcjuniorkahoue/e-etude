'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Matiere = { id: number; name: string }

const champ =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40'

// Les noms de fichiers du Storage n'acceptent ni accents ni espaces
function nettoyer(nom: string) {
  return nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
}

export default function FormCours({ matieres }: { matieres: Matiere[] }) {
  const [supabase] = useState(() => createClient())
  const router = useRouter()

  const [titre, setTitre] = useState('')
  const [description, setDescription] = useState('')
  const [matiereId, setMatiereId] = useState('')
  const [nouvelle, setNouvelle] = useState('')
  const [fichier, setFichier] = useState<File | null>(null)
  const [cle, setCle] = useState(0)
  const [erreur, setErreur] = useState('')
  const [succes, setSucces] = useState('')
  const [chargement, setChargement] = useState(false)

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setSucces('')

    if (!fichier) {
      setErreur('Choisissez un fichier.')
      return
    }
    if (fichier.size > 50 * 1024 * 1024) {
      setErreur('Fichier trop lourd (50 Mo maximum).')
      return
    }

    setChargement(true)

    // 1. Matière (existante ou nouvelle)
    let subjectId: number | null = null
    if (matiereId === 'nouvelle') {
      const nom = nouvelle.trim()
      if (!nom) {
        setChargement(false)
        setErreur('Saisissez le nom de la nouvelle matière.')
        return
      }
      const { data, error } = await supabase
        .from('subjects')
        .insert({ name: nom })
        .select('id')
        .single()
      if (error) {
        setChargement(false)
        setErreur(
          error.message.includes('duplicate')
            ? 'Cette matière existe déjà : choisissez-la dans la liste.'
            : error.message
        )
        return
      }
      subjectId = data.id
    } else if (matiereId) {
      subjectId = Number(matiereId)
    }

    // 2. Envoi du fichier
    const chemin = `${Date.now()}-${nettoyer(fichier.name)}`
    const { error: errUpload } = await supabase.storage
      .from('courses')
      .upload(chemin, fichier, { contentType: fichier.type || undefined })
    if (errUpload) {
      setChargement(false)
      setErreur("Envoi du fichier impossible : " + errUpload.message)
      return
    }

    // 3. Enregistrement du cours
    const { error: errCours } = await supabase.from('courses').insert({
      title: titre.trim(),
      description: description.trim() || null,
      subject_id: subjectId,
      file_path: chemin,
      file_type: fichier.type || null,
    })
    if (errCours) {
      await supabase.storage.from('courses').remove([chemin])
      setChargement(false)
      setErreur(errCours.message)
      return
    }

    setChargement(false)
    setSucces('Cours ajouté.')
    setTitre('')
    setDescription('')
    setMatiereId('')
    setNouvelle('')
    setFichier(null)
    setCle((c) => c + 1) // vide le champ fichier
    router.refresh()
  }

  return (
    <form
      key={cle}
      onSubmit={soumettre}
      className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm"
    >
      <h2 className="text-lg font-bold text-primary">Ajouter un cours</h2>

      <input className={champ} placeholder="Titre du cours" required
        value={titre} onChange={(e) => setTitre(e.target.value)} />

      <textarea className={champ} rows={2} placeholder="Description (facultatif)"
        value={description} onChange={(e) => setDescription(e.target.value)} />

      <select className={champ} required value={matiereId}
        onChange={(e) => setMatiereId(e.target.value)}>
        <option value="">Choisir la matière</option>
        {matieres.map((m) => (
          <option key={m.id} value={m.id}>{m.name}</option>
        ))}
        <option value="nouvelle">+ Nouvelle matière...</option>
      </select>

      {matiereId === 'nouvelle' && (
        <input className={champ} placeholder="Nom de la nouvelle matière" required
          value={nouvelle} onChange={(e) => setNouvelle(e.target.value)} />
      )}

      <input
        type="file"
        required
        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.txt"
        onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
        className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-logo-green/20 file:px-3 file:py-2 file:font-semibold file:text-primary"
      />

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
        {chargement ? 'Envoi en cours...' : 'Ajouter le cours'}
      </button>
    </form>
  )
}