import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Achadinho Barato — achados e ofertas com desconto todo dia",
  description:
    "Achadinho Barato: os melhores achados da Shopee e de outras lojas, com desconto real, preço conferido e link direto para a oferta.",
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
        <div className="topbar">
          🔥 Achados novos <b>todo dia</b> — preço conferido antes de postar
        </div>
        <header className="site">
          <div className="container row">
            <Link href="/" className="logo">
              <LogoMark />
              <span>
                Achadinho Barato
                <small>Achados &amp; ofertas</small>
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
                <h4>Transparência</h4>
                <p style={{ margin: 0 }}>
                  Os links são de afiliado: ao comprar pela loja, podemos
                  receber uma comissão, sem custo extra para você. Preços e
                  disponibilidade podem mudar na loja.
                </p>
              </div>
            </div>
            <div className="legal">
              <span>© {new Date().getFullYear()} Achadinho Barato</span>
              <span>Feito para quem ama um achadinho 🛒</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
