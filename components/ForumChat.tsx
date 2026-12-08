'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export type Message = {
  id: number
  user_id: string
  content: string
  created_at: string
}

export default function ForumChat({
  initial,
  noms: nomsInitiaux,
  moiId,
  estAdmin,
}: {
  initial: Message[]
  noms: Record<string, string>
  moiId: string
  estAdmin: boolean
}) {
  const [supabase] = useState(() => createClient())
  const [messages, setMessages] = useState<Message[]>(initial)
  const [noms, setNoms] = useState(nomsInitiaux)
  const [texte, setTexte] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const bas = useRef<HTMLDivElement>(null)
  const nomsRef = useRef(noms)

  useEffect(() => {
    nomsRef.current = noms
  }, [noms])

  const ajouter = (m: Message) =>
    setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]))

  // Temps réel : nouveaux messages et suppressions
  useEffect(() => {
    const chargerNom = async (id: string) => {
      if (nomsRef.current[id]) return
      const { data } = await supabase
        .from('public_profiles')
        .select('id, full_name')
        .eq('id', id)
        .single()
      if (data) setNoms((p) => ({ ...p, [id]: data.full_name ?? 'Élève' }))
    }

    const canal = supabase
      .channel('forum')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'forum_messages' },
        (payload) => {
          const m = payload.new as Message
          ajouter(m)
          chargerNom(m.user_id)
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'forum_messages' },
        (payload) => {
          const id = (payload.old as { id: number }).id
          setMessages((prev) => prev.filter((x) => x.id !== id))
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(canal)
    }
  }, [supabase])

  // Défiler vers le dernier message
  useEffect(() => {
    bas.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const envoyer = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const contenu = texte.trim()
    if (!contenu || envoi) return

    setEnvoi(true)
    setErreur('')
    const { data, error } = await supabase
      .from('forum_messages')
      .insert({ content: contenu })
      .select()
      .single()
    setEnvoi(false)

    if (error) {
      setErreur('Message non envoyé : ' + error.message)
      return
    }
    ajouter(data as Message)
    setTexte('')
  }

  // Réservé à l'admin (la base refuse aussi la suppression aux élèves)
  const supprimer = async (id: number) => {
    if (!confirm('Supprimer ce message ?')) return
    const { error } = await supabase.from('forum_messages').delete().eq('id', id)
    if (error) setErreur(error.message)
    else setMessages((prev) => prev.filter((x) => x.id !== id))
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto rounded-xl bg-logo-green/10 p-3">
        {messages.length === 0 && (
          <p className="py-8 text-center text-gray-500">Aucun message. Lancez la discussion !</p>
        )}

        {messages.map((m) => {
          const moi = m.user_id === moiId
          return (
            <div key={m.id} className={`flex ${moi ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-2 shadow-sm sm:max-w-[70%] ${
                  moi ? 'bg-primary text-white' : 'bg-white'
                }`}
              >
                <p className={`text-xs font-semibold ${moi ? 'text-white/80' : 'text-accent-dark'}`}>
                  {moi ? 'Moi' : noms[m.user_id] ?? 'Élève'}
                </p>
                <p className="whitespace-pre-wrap break-words text-sm">{m.content}</p>
                <div
                  className={`mt-1 flex items-center justify-end gap-3 text-[11px] ${
                    moi ? 'text-white/70' : 'text-gray-500'
                  }`}
                >
                  <span suppressHydrationWarning>
                    {new Date(m.created_at).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {estAdmin && (
                    <button onClick={() => supprimer(m.id)} className="underline hover:no-underline">
                      Supprimer
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={bas} />
      </div>

      {erreur && (
        <p className="mt-2 rounded-lg bg-accent/15 px-3 py-2 text-sm text-accent-dark">{erreur}</p>
      )}

      <form onSubmit={envoyer} className="mt-2 flex items-end gap-2">
        <textarea
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              envoyer()
            }
          }}
          maxLength={2000}
          rows={1}
          placeholder="Écrire un message..."
          className="max-h-32 min-h-[42px] flex-1 resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:border-primary focus:ring-2 focus:ring-logo-green/40"
        />
        <button
          type="submit"
          disabled={envoi || !texte.trim()}
          className="rounded-lg bg-primary px-4 py-2 font-semibold text-white transition hover:bg-primary-dark disabled:opacity-50"
        >
          Envoyer
        </button>
      </form>
    </div>
  )
}