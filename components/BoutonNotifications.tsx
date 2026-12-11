'use client'

import { useEffect, useState } from 'react'

type Etat = 'chargement' | 'non_supporte' | 'ios_a_installer' | 'refuse' | 'inactif' | 'actif'

function cleVapid(base64: string) {
  const rembourrage = '='.repeat((4 - (base64.length % 4)) % 4)
  const b64 = (base64 + rembourrage).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

export default function BoutonNotifications({ complet = false }: { complet?: boolean }) {
  const [etat, setEtat] = useState<Etat>('chargement')
  const [erreur, setErreur] = useState('')
  const [occupe, setOccupe] = useState(false)
  const cle = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY

  useEffect(() => {
    const demarrer = async () => {
      const ua = navigator.userAgent
      const ios =
        /iphone|ipad|ipod/i.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true

      if (!cle || !('serviceWorker' in navigator)) {
        setEtat('non_supporte')
        return
      }
      if (!('PushManager' in window) || !('Notification' in window)) {
        setEtat(ios && !standalone ? 'ios_a_installer' : 'non_supporte')
        return
      }
      if (Notification.permission === 'denied') {
        setEtat('refuse')
        return
      }
      try {
        await navigator.serviceWorker.register('/sw.js')
        const reg = await navigator.serviceWorker.ready
        const abo = await reg.pushManager.getSubscription()
        setEtat(abo ? 'actif' : 'inactif')
      } catch {
        setEtat('non_supporte')
      }
    }
    demarrer()
  }, [cle])

  const activer = async () => {
    setErreur('')
    setOccupe(true)
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setEtat(permission === 'denied' ? 'refuse' : 'inactif')
        return
      }
      const reg = await navigator.serviceWorker.ready
      const abo =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: cleVapid(cle!) as BufferSource,
        }))
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(abo.toJSON()),
      })
      if (!res.ok) throw new Error('enregistrement')
      setEtat('actif')
    } catch {
      setErreur("Impossible d'activer les notifications. Réessayez.")
    } finally {
      setOccupe(false)
    }
  }

  const desactiver = async () => {
    setErreur('')
    setOccupe(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const abo = await reg.pushManager.getSubscription()
      if (abo) {
        await fetch('/api/push/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: abo.endpoint }),
        })
        await abo.unsubscribe()
      }
      setEtat('inactif')
    } catch {
      setErreur('Impossible de désactiver les notifications.')
    } finally {
      setOccupe(false)
    }
  }

  if (etat === 'chargement') return null

  // Version du menu : uniquement le bouton d'activation
  if (!complet) {
    if (etat !== 'inactif') return null
    return (
      <button
        onClick={activer}
        disabled={occupe}
        className="w-full rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
      >
        🔔 Activer les notifications
      </button>
    )
  }

  // Version de la page « Mon profil »
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <h2 className="mb-2 text-lg font-bold text-primary">Notifications</h2>

      {etat === 'actif' && (
        <>
          <p className="text-sm">🔔 Activées sur cet appareil : vous êtes prévenu à chaque nouvelle annonce.</p>
          <button
            onClick={desactiver}
            disabled={occupe}
            className="mt-3 rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-60"
          >
            Désactiver
          </button>
        </>
      )}
      {etat === 'inactif' && (
        <>
          <p className="text-sm">Recevez une alerte sur ce téléphone à chaque nouvelle annonce.</p>
          <button
            onClick={activer}
            disabled={occupe}
            className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
          >
            🔔 Activer les notifications
          </button>
        </>
      )}
      {etat === 'refuse' && (
        <p className="text-sm">
          Les notifications sont bloquées pour ce site. Autorisez-les dans les réglages du navigateur
          (icône à gauche de l'adresse), puis rechargez la page.
        </p>
      )}
      {etat === 'ios_a_installer' && (
        <p className="text-sm">
          Sur iPhone et iPad, installez d'abord l'application : dans Safari, touchez Partager, puis « Sur
          l'écran d'accueil ». Ouvrez-la ensuite depuis l'icône pour activer les notifications.
        </p>
      )}
      {etat === 'non_supporte' && (
        <p className="text-sm">Ce navigateur ne permet pas les notifications, ou elles ne sont pas encore configurées.</p>
      )}

      {erreur && <p className="mt-2 text-sm text-accent-dark">{erreur}</p>}
    </div>
  )
}