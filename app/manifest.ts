import type { MetadataRoute } from 'next'
import { APP_NOM } from '@/lib/config'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NOM,
    short_name: APP_NOM,
    description: 'Cours, annonces et forum du groupe',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAFAF7',
    theme_color: '#2E7D4F',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}