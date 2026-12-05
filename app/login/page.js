import Link from "next/link";
import { redirect } from "next/navigation";
import BrandPanel from "../brand-panel";
import { getCurrentEstablishment } from "../../lib/current-establishment";
import { productionLoginConfigured } from "../../lib/production-auth";
import { TEST_CODE } from "../../lib/test-login";
import LoginForm from "./login-form";

export const metadata = { title: "Entrar | Chat Agenda" };

export default async function LoginPage() {
  const development = process.env.NODE_ENV === "development";
  if ((await getCurrentEstablishment()).establishment) redirect("/dashboard");

  return (
    <main className="shell">
      <BrandPanel />
      <section className="form-panel login-panel" aria-labelledby="login-title">
        <header>
          <div className="form-mark" aria-hidden="true"><span /></div>
          <h1 id="login-title">Entrar com WhatsApp<span>.</span></h1>
          <p>Informe o WhatsApp cadastrado no Chat Agenda.</p>
        </header>
        <LoginForm enabled={development || productionLoginConfigured()} testCode={development ? TEST_CODE : null} />
        <p className="auth-link">Ainda não tem cadastro? <Link href="/cadastro">Cadastre seu estabelecimento</Link></p>
      </section>
    </main>
  );
}
