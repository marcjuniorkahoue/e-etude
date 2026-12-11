import { NextResponse } from 'next/server'
import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib'
import { createClient } from '@/lib/supabase/server'
import { lireAcces } from '@/lib/profil'
import { APP_NOM } from '@/lib/config'
import {
  LIBELLES_ACTIONS,
  TABLES,
  chargerNoms,
  details,
  nomElement,
  type Entree,
} from '@/lib/audit'

const LIMITE = 500

// La police standard du PDF ne gère que le Latin-1 et quelques signes :
// le reste (emojis, flèches...) est remplacé pour éviter une erreur
const SPECIAUX = new Set('‘’‚“”„…–—•€™ŒœŠšŸŽž†‡ˆ‰‹›ƒ')

function propre(texte: unknown): string {
  const s = String(texte ?? '')
    .replace(/[\u202f\u00a0\u2009]/g, ' ')
    .replace(/→/g, '->')
    .replace(/\r/g, '')
  let sortie = ''
  for (const c of s) {
    const code = c.codePointAt(0) ?? 63
    if (c === '\n') sortie += c
    else if (code < 32 || (code >= 127 && code <= 159)) sortie += ' '
    else if (code <= 255 || SPECIAUX.has(c)) sortie += c
    else sortie += '?'
  }
  return sortie
}

// Découpe un texte en lignes qui tiennent dans la largeur disponible
function decouper(texte: string, police: PDFFont, taille: number, largeur: number): string[] {
  const lignes: string[] = []
  for (const paragraphe of propre(texte).split('\n')) {
    let courante = ''
    for (const mot of paragraphe.split(' ')) {
      const essai = courante ? courante + ' ' + mot : mot
      if (police.widthOfTextAtSize(essai, taille) <= largeur) {
        courante = essai
        continue
      }
      if (courante) {
        lignes.push(courante)
        courante = ''
      }
      // Mot plus long qu'une ligne : on le coupe
      let morceau = mot
      while (police.widthOfTextAtSize(morceau, taille) > largeur && morceau.length > 1) {
        let n = morceau.length
        while (n > 1 && police.widthOfTextAtSize(morceau.slice(0, n), taille) > largeur) n--
        lignes.push(morceau.slice(0, n))
        morceau = morceau.slice(n)
      }
      courante = morceau
    }
    lignes.push(courante)
  }
  return lignes
}

const dateFr = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', {
    timeZone: 'Africa/Abidjan',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

type Couleur = ReturnType<typeof rgb>
type Style = { police: PDFFont; taille: number; couleur: Couleur }
type LigneDessin = Style & { texte: string; retrait: number }

export async function GET(request: Request) {
  const supabase = await createClient()
  const acces = await lireAcces(supabase)
  if (!acces) return NextResponse.json({ error: 'Non connecté' }, { status: 401 })
  if (!acces.profil.permissions.includes('view_audit')) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  const table = new URL(request.url).searchParams.get('table') ?? ''
  const filtreActif = table !== '' && !!TABLES[table]

  let requete = supabase
    .from('audit_logs')
    .select('id, actor_name, action, table_name, record_id, old_data, new_data, created_at')
    .order('created_at', { ascending: false })
    .limit(LIMITE)
  if (filtreActif) requete = requete.eq('table_name', table)

  const { data, error } = await requete
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const entrees = (data ?? []) as Entree[]
  const noms = await chargerNoms(supabase, entrees)

  // --- Construction du PDF ---
  const pdf = await PDFDocument.create()
  const normal = await pdf.embedFont(StandardFonts.Helvetica)
  const gras = await pdf.embedFont(StandardFonts.HelveticaBold)
  pdf.setTitle("Journal d'audit")
  pdf.setAuthor(propre(APP_NOM))
  pdf.setCreator(propre(APP_NOM))

  const VERT = rgb(0.18, 0.49, 0.31)
  const GRIS = rgb(0.36, 0.36, 0.36)
  const NOIR = rgb(0.12, 0.16, 0.14)
  const TRAIT = rgb(0.85, 0.85, 0.85)

  const LARGEUR_PAGE = 595.28
  const HAUTEUR_PAGE = 841.89
  const MARGE = 40
  const BAS = 50
  const LARGEUR = LARGEUR_PAGE - 2 * MARGE
  const INTERLIGNE = 1.35

  const STYLE_TITRE: Style = { police: gras, taille: 10, couleur: NOIR }
  const STYLE_TEXTE: Style = { police: normal, taille: 9, couleur: NOIR }
  const STYLE_DETAIL: Style = { police: normal, taille: 8.5, couleur: GRIS }
  const STYLE_SOUS_TITRE: Style = { police: gras, taille: 8.5, couleur: GRIS }

  let page = pdf.addPage([LARGEUR_PAGE, HAUTEUR_PAGE])
  let y = HAUTEUR_PAGE - MARGE

  const nouvellePage = () => {
    page = pdf.addPage([LARGEUR_PAGE, HAUTEUR_PAGE])
    page.drawText(propre(`${APP_NOM} - Journal d'audit`), {
      x: MARGE,
      y: HAUTEUR_PAGE - 28,
      size: 8,
      font: normal,
      color: GRIS,
    })
    y = HAUTEUR_PAGE - 45
  }

  // En-tête de la première page
  page.drawText("Journal d'audit", { x: MARGE, y: y - 18, size: 18, font: gras, color: VERT })
  y -= 30

  const maintenant = dateFr(new Date().toISOString())
  const sousTitres = [
    APP_NOM,
    filtreActif ? `Filtre : ${TABLES[table]}` : 'Toutes les actions',
    `Généré le ${maintenant} par ${acces.profil.full_name ?? 'un utilisateur'}`,
    `${entrees.length} action(s)` +
      (entrees.length >= LIMITE ? ` (les ${LIMITE} plus récentes)` : ''),
  ]
  for (const t of sousTitres) {
    for (const l of decouper(t, normal, 9, LARGEUR)) {
      page.drawText(l, { x: MARGE, y: y - 9, size: 9, font: normal, color: GRIS })
      y -= 12
    }
  }
  page.drawLine({
    start: { x: MARGE, y: y - 2 },
    end: { x: LARGEUR_PAGE - MARGE, y: y - 2 },
    thickness: 1,
    color: VERT,
  })
  y -= 16

  if (entrees.length === 0) {
    page.drawText('Aucune action enregistrée.', {
      x: MARGE,
      y: y - 10,
      size: 10,
      font: normal,
      color: NOIR,
    })
  }

  // Une fiche par action
  for (const e of entrees) {
    const lignes: LigneDessin[] = []
    const ajouter = (texte: string, style: Style, retrait = 0) => {
      for (const l of decouper(texte, style.police, style.taille, LARGEUR - retrait)) {
        lignes.push({ ...style, texte: l, retrait })
      }
    }

    const action = LIBELLES_ACTIONS[e.action] ?? e.action
    const type = TABLES[e.table_name] ?? e.table_name
    ajouter(`${dateFr(e.created_at)}  |  ${action}  |  ${type}`, STYLE_TITRE)
    ajouter(`Auteur : ${e.actor_name ?? 'Système'}`, STYLE_TEXTE)
    ajouter(`Élément : ${nomElement(e, noms)}`, STYLE_TEXTE)

    const d = details(e, noms)
    if (d) {
      ajouter(d.titre, STYLE_SOUS_TITRE, 10)
      if (d.lignes.length === 0) ajouter('Aucun changement visible.', STYLE_DETAIL, 10)
      for (const l of d.lignes) {
        const texte =
          l.valeur !== undefined
            ? `${l.label} : ${l.valeur}`
            : `${l.label} : ${l.avant} -> ${l.apres}`
        ajouter('- ' + texte, STYLE_DETAIL, 16)
      }
    }

    // Une fiche n'est coupée entre deux pages que si elle dépasse une page entière
    const hauteur = lignes.reduce((s, l) => s + l.taille * INTERLIGNE, 0) + 12
    const utile = HAUTEUR_PAGE - 45 - BAS
    if (y - hauteur < BAS && hauteur <= utile) nouvellePage()

    for (const l of lignes) {
      const lh = l.taille * INTERLIGNE
      if (y - lh < BAS) nouvellePage()
      if (l.texte !== '') {
        page.drawText(l.texte, {
          x: MARGE + l.retrait,
          y: y - l.taille,
          size: l.taille,
          font: l.police,
          color: l.couleur,
        })
      }
      y -= lh
    }

    page.drawLine({
      start: { x: MARGE, y: y - 3 },
      end: { x: LARGEUR_PAGE - MARGE, y: y - 3 },
      thickness: 0.5,
      color: TRAIT,
    })
    y -= 12
  }

  // Pied de page : numéros et mention de confidentialité
  const pages = pdf.getPages()
  pages.forEach((p, i) => {
    const numero = `Page ${i + 1} / ${pages.length}`
    p.drawText(numero, {
      x: LARGEUR_PAGE - MARGE - normal.widthOfTextAtSize(numero, 8),
      y: 25,
      size: 8,
      font: normal,
      color: GRIS,
    })
    p.drawText('Document confidentiel : contient des données personnelles', {
      x: MARGE,
      y: 25,
      size: 8,
      font: normal,
      color: GRIS,
    })
  })

  const octets = await pdf.save()
  const date = new Date().toISOString().slice(0, 10)

  return new NextResponse(octets as unknown as BodyInit, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="journal-audit-${date}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}