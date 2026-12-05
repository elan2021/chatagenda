import Image from "next/image";
import Link from "next/link";
import styles from "./sales.module.css";

export const metadata = {
  title: "Chat Agenda | Agendamento online para seu negócio",
  description: "Compartilhe seu link de reservas, cadastre seus serviços e organize os atendimentos do seu negócio em um só calendário.",
};

const features = [
  {
    icon: "link",
    title: "Um link para agendar",
    description: "Compartilhe a página do seu negócio no WhatsApp ou na bio do Instagram. O cliente escolhe o serviço, a data e o horário pelo celular.",
  },
  {
    icon: "calendar",
    title: "Sua agenda em ordem",
    description: "Veja os atendimentos no calendário. Quando um horário é reservado, o sistema bloqueia esse horário na agenda.",
  },
  {
    icon: "spark",
    title: "Serviços do seu jeito",
    description: "Monte seu catálogo com fotos, preços e duração. Na página pública, mostre sua identidade e onde você atende.",
  },
];

const steps = [
  ["Cadastre seu negócio", "Escolha o nome do estabelecimento e crie o link da sua página."],
  ["Adicione seus serviços", "Defina o que você oferece, quanto custa e quanto tempo leva."],
  ["Compartilhe o link", "Seus clientes fazem a reserva, e o atendimento aparece no seu painel."],
];

function Wordmark() {
  return (
    <Link className={styles.brand} href="/" aria-label="Chat Agenda, início">
      <span className={styles.brandIcon} aria-hidden="true"><span /></span>
      <span>Chat <em>Agenda</em></span>
    </Link>
  );
}

export default function SalesPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Wordmark />
          <nav className={styles.nav} aria-label="Página de vendas">
            <a href="#recursos">Recursos</a>
            <a href="#como-funciona">Como funciona</a>
          </nav>
          <Link className={styles.login} href="/login">Entrar</Link>
        </div>
      </header>
      <main>
        <section className={styles.hero} aria-labelledby="sales-title">
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>Agendamento online</p>
              <h1 id="sales-title">Sua agenda cheia<br className={styles.heroBreak} /> <em>e organizada.</em></h1>
              <p className={styles.lead}>Dê aos seus clientes um link para agendar e acompanhe os atendimentos em um só lugar. Para salões, estúdios e profissionais que atendem com hora marcada.</p>
              <div className={styles.actions}>
                <Link className={styles.primary} href="/cadastro">Cadastrar meu negócio</Link>
                <a className={styles.secondary} href="#como-funciona">Ver como funciona</a>
              </div>
            </div>
            <div className={styles.heroVisual}>
              <div className={styles.heroPhoto}>
                <Image src="/sales-studio.webp" alt="Profissional fazendo a manicure de uma cliente em um estúdio de beleza" fill sizes="(max-width: 780px) 92vw, 540px" preload />
              </div>
              <div className={styles.preview} aria-label="Exemplo de agenda">
                <div className={styles.previewHeader}>
                  <span className={styles.previewIcon} aria-hidden="true">▦</span>
                  <strong>Agenda de hoje</strong>
                  <small>Exemplo</small>
                </div>
                <div className={styles.previewRow}><time dateTime="09:00">09:00</time><span>Design de sobrancelhas</span></div>
                <div className={styles.previewRow}><time dateTime="10:30">10:30</time><span>Manicure</span></div>
              </div>
            </div>
          </div>
        </section>
        <section className={styles.features} id="recursos" aria-labelledby="features-title">
          <h2 id="features-title">Do primeiro agendamento ao atendimento</h2>
          <div className={styles.featureGrid}>
            {features.map(({ icon, title, description }) => (
              <article key={title} className={styles.feature}>
                <span className={styles.featureIcon} aria-hidden="true">{icon === "link" ? "↗" : icon === "calendar" ? "▦" : "✦"}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>
        <section className={styles.how} id="como-funciona" aria-labelledby="how-title">
          <h2 id="how-title">Coloque seu negócio na agenda</h2>
          <ol className={styles.steps}>
            {steps.map(([title, description], index) => (
              <li key={title}>
                <span aria-hidden="true">{index + 1}</span>
                <div><h3>{title}</h3><p>{description}</p></div>
              </li>
            ))}
          </ol>
        </section>
        <section className={styles.faq} aria-labelledby="faq-title">
          <h2 id="faq-title">Dúvidas frequentes</h2>
          <div>
            <details>
              <summary>Meu cliente precisa criar uma conta?</summary>
              <p>Para reservar, basta abrir o link do seu negócio, escolher o horário e preencher nome e WhatsApp.</p>
            </details>
            <details>
              <summary>Como o cliente consulta um horário marcado?</summary>
              <p>Na página do estabelecimento, ele abre “Meus agendamentos” e informa o WhatsApp usado na reserva.</p>
            </details>
          </div>
        </section>
        <section className={styles.final} aria-labelledby="final-title">
          <div><h2 id="final-title">Pronto para receber agendamentos online?</h2><p>Crie a página do seu negócio e tenha um link para compartilhar com seus clientes.</p></div>
          <Link className={styles.primary} href="/cadastro">Cadastrar meu negócio</Link>
        </section>
      </main>
      <footer className={styles.footer}><Wordmark /><Link className={styles.login} href="/login">Acessar meu painel</Link></footer>
    </div>
  );
}
