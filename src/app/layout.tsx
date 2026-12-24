import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'

// Archivo with its width axis, from the fontsource package. Loading it through next/font
// preloads the file, so the title doesn't wait for the stylesheet to ask for it.
const archivo = localFont({
  src: '../../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-archivo',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
  // globals.css already has a fallback face fitted to Archivo.
  adjustFontFallback: false,
})

const title = 'Rajeet Ash, Robotics & AI Engineer'
const description =
  'Rajeet Ash studies Robotics and AI at UEM Kolkata and builds AI backends, native Android apps and cloud services. Projects include JUKE, THERMIS and IntentFence.'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://portfolio.rajeet.in'),
  title,
  description,
  authors: [{ name: 'Rajeet Ash' }],
  creator: 'Rajeet Ash',
  alternates: { canonical: '/' },
  icons: { icon: '/r.png', apple: '/r.png' },
  openGraph: {
    title,
    description,
    type: 'profile',
    locale: 'en_IN',
    siteName: 'Rajeet Ash',
    images: [{ url: '/r.png', width: 460, height: 460, alt: 'Rajeet Ash' }],
  },
  twitter: { card: 'summary', title, description, creator: '@RajeetAsh', images: ['/r.png'] },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f2e25',
  colorScheme: 'dark',
}

// Runs before the first paint, so a reload in the same session never flashes the intro screen.
// The key matches SEEN_KEY in Loader.tsx.
const introSeen =
  "try{if(sessionStorage.getItem('portfolio:intro-seen'))document.documentElement.setAttribute('data-intro-seen','')}catch(e){}"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introSeen }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
