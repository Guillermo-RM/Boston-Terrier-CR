import type { Metadata } from 'next'
import Script from 'next/script'
import type { ReactNode } from 'react'
import { PublicChrome } from '@/components/public-chrome/PublicChrome'
import { getWhatsappHref } from '@/lib/whatsapp'
import { GUIDE_URL, RELATED_SITES, SITE_DESCRIPTION, SITE_LOGO, SITE_NAME, SITE_SHARE_IMAGE, SITE_URL, SOCIAL_LINKS } from '@/lib/site'
import './globals.css'

const GOOGLE_ANALYTICS_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-31645M7Y4B'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Cachorros Boston Terrier en Costa Rica | Boston Terrier CR',
    template: '%s | Boston Terrier CR',
  },
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'es_CR',
    url: '/',
    siteName: 'Boston Terrier CR',
    title: 'Cachorros Boston Terrier en Costa Rica',
    description: SITE_DESCRIPTION,
    images: [{ url: SITE_SHARE_IMAGE, width: 1600, height: 900, alt: 'Cachorros Boston Terrier en un hogar en Costa Rica' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cachorros Boston Terrier en Costa Rica',
    description: SITE_DESCRIPTION,
    images: [SITE_SHARE_IMAGE],
  },
  robots: { index: true, follow: true },
  category: 'Mascotas',
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const whatsappHref = getWhatsappHref('Hola, quisiera información sobre los cachorros Boston Terrier disponibles en Costa Rica.')
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        alternateName: ['Boston Terrier CR', 'Maison Boston'],
        url: SITE_URL,
        logo: SITE_LOGO,
        description: SITE_DESCRIPTION,
        sameAs: [...SOCIAL_LINKS, ...RELATED_SITES],
        address: { '@type': 'PostalAddress', addressLocality: 'Alajuela', addressCountry: 'CR' },
        areaServed: { '@type': 'Country', name: 'Costa Rica' },
        knowsAbout: ['Boston Terrier', 'Boston Blue', 'cuidado de cachorros', 'crianza responsable'],
        contactPoint: { '@type': 'ContactPoint', contactType: 'sales', telephone: '+50672006675', availableLanguage: 'Spanish' },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: 'es-CR',
        description: SITE_DESCRIPTION,
        publisher: { '@id': `${SITE_URL}/#organization` },
        subjectOf: { '@id': `${GUIDE_URL}#collection` },
      },
    ],
  }

  return (
    <html lang="es" data-scroll-behavior="smooth">
      <body>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ANALYTICS_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){window.dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GOOGLE_ANALYTICS_ID}', { page_path: window.location.pathname });
            document.addEventListener('click', function (event) {
              var target = event.target;
              var link = target && target.closest ? target.closest('a[href*="wa.me"], a[href*="whatsapp.com"]') : null;
              if (link) gtag('event', 'generate_lead', { method: 'whatsapp', page_path: window.location.pathname });
            });
          `}
        </Script>
        <script id="site-structured-data" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
        <PublicChrome whatsappHref={whatsappHref} />
        {children}
      </body>
    </html>
  )
}
