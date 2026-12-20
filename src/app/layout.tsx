import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import ChristmasDecor from "@/components/ChristmasDecor";
import {
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      { url: OG_IMAGE, width: 800, height: 800, alt: `Logo do ${SITE_NAME}` },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: "pt-BR",
  description: SITE_DESCRIPTION,
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${SITE_URL}/?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
  publisher: {
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}${OG_IMAGE}`,
    sameAs: [
      "https://www.instagram.com/achadinho.barato.oficial/",
      "https://www.threads.com/@achadinho.barato.oficial",
    ],
  },
};

function LogoMark({ light = false }: { light?: boolean }) {
  return (
    <span className="mark" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path
          d="M4 7h16l-1.4 9.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.6L4.4 5.2A1.6 1.6 0 0 0 2.8 4H2"
          stroke={light ? "#fff" : "#ee4d2d"}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="9" cy="21" r="1.5" fill={light ? "#fff" : "#ee4d2d"} />
        <circle cx="17" cy="21" r="1.5" fill={light ? "#fff" : "#ee4d2d"} />
        <path
          d="M8.5 11.5l2.2 2.2 4.3-4.4"
          stroke="#0e9f6e"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <JsonLd data={websiteJsonLd} />
        <ChristmasDecor />
        <div className="topbar">
          🎄 Achados de Natal <b>todo dia</b> — presente bom pagando menos 🎁
        </div>
        <header className="site">
          <div className="container row">
            <Link href="/" className="logo">
              <LogoMark />
              <span>
                Achadinho Barato
                <small>Achados &amp; ofertas 🎄</small>
              </span>
            </Link>
            <nav>
              <Link href="/" className="hide-sm">Início</Link>
              <Link href="/?ordem=menor-preco" className="hide-sm">Menor preço</Link>
              <Link href="/admin" className="cta">Painel</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site">
          <div className="container">
            <div className="cols">
              <div>
                <span className="logo">
                  <LogoMark />
                  <span>Achadinho Barato</span>
                </span>
                <p style={{ margin: 0, maxWidth: 380 }}>
                  Garimpamos os melhores achados da Shopee e de outras lojas
                  para você pagar menos, sem perder tempo procurando.
                </p>
              </div>
              <div>
                <h4>Navegue</h4>
                <Link href="/">Ofertas do dia</Link>
                <Link href="/?ordem=menor-preco">Menor preço</Link>
                <Link href="/?ordem=maior-preco">Maior preço</Link>
              </div>
              <div>
                <h4>Como funciona</h4>
                <p style={{ margin: 0 }}>
                  A gente garimpa, confere o preço e te leva direto pra loja
                  pra finalizar a compra com segurança. Preços e
                  disponibilidade podem mudar por lá.
                </p>
                <p className="fine-print">
                  Comprando pelos nossos links, a loja pode nos recompensar —
                  sem custo extra pra você. ❤️
                </p>
              </div>
            </div>
            <div className="legal">
              <span>© {new Date().getFullYear()} Achadinho Barato</span>
              <span>Feito para quem ama um achadinho 🎄🛒</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
