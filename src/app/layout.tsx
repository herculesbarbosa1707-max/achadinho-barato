import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Achadinho Barato — os melhores preços da internet",
  description: "Achadinho Barato: ofertas com desconto na Shopee, Mercado Livre, Amazon e Magalu.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="site">
          <div className="container row">
            <Link href="/" className="logo">🛒 Achadinho Barato</Link>
            <nav>
              <Link href="/">Início</Link>
              <Link href="/admin">Painel do admin</Link>
            </nav>
          </div>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
