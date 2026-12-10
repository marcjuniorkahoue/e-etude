'use client'

import { useEffect, useState } from 'react'

type InviteInstallation = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function BoutonInstaller() {
  const [invite, setInvite] = useState<InviteInstallation | null>(null)
  const [plateforme, setPlateforme] = useState<'ios' | 'android' | 'autre'>('autre')
  const [installee, setInstallee] = useState(true)
  const [aide, setAide] = useState(false)

  useEffect(() => {
    const ua = navigator.userAgent
    const ios =
      /iphone|ipad|ipod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const android = /android/i.test(ua)
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true

    setPlateforme(ios ? 'ios' : android ? 'android' : 'autre')
    setInstallee(standalone)

    const avant = (e: Event) => {
      e.preventDefault()
      setInvite(e as InviteInstallation)
    }
    const apres = () => {
      setInstallee(true)
      setInvite(null)
    }
    window.addEventListener('beforeinstallprompt', avant)
    window.addEventListener('appinstalled', apres)
    return () => {
      window.removeEventListener('beforeinstallprompt', avant)
      window.removeEventListener('appinstalled', apres)
    }
  }, [])

  if (installee) return null
  if (!invite && plateforme === 'autre') return null

  const installer = async () => {
    if (invite) {
      await invite.prompt()
      await invite.userChoice
      setInvite(null)
      return
    }
    setAide((v) => !v)
  }

  return (
    <div>
      <button
        onClick={installer}
        className="w-full rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-white transition hover:bg-accent-dark"
      >
        📲 Installer l'application
      </button>
      {aide && (
        <p className="mt-2 rounded-lg bg-logo-green/15 p-2 text-xs text-gray-700">
          {plateforme === 'ios'
            ? "Dans Safari, touchez le bouton Partager (le carré avec une flèche), puis « Sur l'écran d'accueil »."
            : "Ouvrez le menu ⋮ du navigateur, puis touchez « Installer l'application » ou « Ajouter à l'écran d'accueil »."}
        </p>
      )}
    </div>
  )
}