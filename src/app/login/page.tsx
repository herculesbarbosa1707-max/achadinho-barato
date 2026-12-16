import { Suspense } from "react";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <div>
      <h1>Entrar no painel</h1>
      <p className="muted">Acesso restrito a administradores.</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
