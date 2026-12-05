import Link from "next/link";
import BrandPanel from "./brand-panel";
import RegistrationForm from "./registration-form";

export default function Home() {
  return (
    <main className="shell">
      <BrandPanel />
      <section className="form-panel" aria-labelledby="registration-title">
        <header>
          <div className="form-mark" aria-hidden="true"><span /></div>
          <h1 id="registration-title">Cadastre seu<br className="desktop-break" /> estabelecimento<span>.</span></h1>
          <p>Preencha seus dados para começar no Chat Agenda.</p>
        </header>
        <RegistrationForm />
        <p className="auth-link">Já tem cadastro? <Link href="/login">Entrar</Link></p>
      </section>
    </main>
  );
}
