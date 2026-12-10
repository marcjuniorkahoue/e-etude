import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { APP_NOM } from '@/lib/config'
import EnregistrerSW from '@/components/EnregistrerSW'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

export const metadata: Metadata = {
  title: APP_NOM,
  description: 'Cours, annonces et forum du groupe',
  appleWebApp: { capable: true, title: APP_NOM, statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  themeColor: '#2E7D4F',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      translate="no"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      <body suppressHydrationWarning>
        {children}
        <EnregistrerSW />
      </body>
    </html>
  )
}