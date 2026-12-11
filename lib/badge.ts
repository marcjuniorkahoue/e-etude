// Affiche un chiffre sur l'icône de l'application installée (si le téléphone le permet)
export async function definirBadge(n: number) {
  try {
    const nav = navigator as Navigator & {
      setAppBadge?: (n?: number) => Promise<void>
      clearAppBadge?: () => Promise<void>
    }
    if (n > 0 && nav.setAppBadge) await nav.setAppBadge(n)
    else if (nav.clearAppBadge) await nav.clearAppBadge()
  } catch {
    // non supporté ou non autorisé : sans conséquence
  }
}