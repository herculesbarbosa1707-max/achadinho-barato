import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false, follow: false },
};
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="container">
      <div className="login-wrap">
        <div className="login-head">
          <span className="mark" aria-hidden="true">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 7h16l-1.4 9.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.6L4.4 5.2A1.6 1.6 0 0 0 2.8 4H2"
                stroke="#fff"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="9" cy="21" r="1.5" fill="#fff" />
              <circle cx="17" cy="21" r="1.5" fill="#fff" />
            </svg>
          </span>
          <h1 style={{ fontSize: 28 }}>Entrar no painel</h1>
          <p className="muted" style={{ margin: 0 }}>
            Acesso restrito a administradores do Achadinho Barato.
          </p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
