import { getImageProps } from "next/image";
import Link from "next/link";
import SalesDemo from "./sales-demo";
import SalesMenu from "./sales-menu";
import styles from "./sales.module.css";

export const metadata = {
  title: "Chat Agenda | Artes interativas de agendamento",
  description: "Transforme sua arte em uma página personalizada que recebe agendamentos online. Para manicures, salões, estúdios e profissionais da beleza.",
};

const desktopArt = { src: "/chat-agenda-vendas.png", width: 1024, height: 1536 };
const mobileArt = { src: "/chat-agenda-vendas-mobile.png?v=2", width: 941, height: 1672 };
const { props: desktopImage } = getImageProps({ ...desktopArt, alt: "", unoptimized: true, loading: "eager", fetchPriority: "high" });

function position(desktop, mobile) {
  const coordinates = (bounds, art, prefix) => {
    const [left, top, width, height] = bounds;
    return {
      [`--${prefix}left`]: `${left / art.width * 100}%`,
      [`--${prefix}top`]: `${top / art.height * 100}%`,
      [`--${prefix}width`]: `${width / art.width * 100}%`,
      [`--${prefix}height`]: `${height / art.height * 100}%`,
    };
  };
  const mobileCoordinates = mobile ? coordinates(mobile, mobileArt, "mobile-") : {};
  return { ...coordinates(desktop, desktopArt, ""), ...mobileCoordinates };
}

export default function SalesPage() {
  const phone = process.env.SALES_WHATSAPP?.trim();
  const whatsapp = /^[1-9]\d{7,14}$/.test(phone ?? "")
    ? "https://wa.me/" + phone + "?" + new URLSearchParams({ text: "Olá! Quero saber como ter meu Chat Agenda." })
    : null;

  return (
    <main className={styles.page} id="inicio">
      <div className={styles.poster}>
        <picture className={styles.picture}>
          <source media="(max-width: 600px)" srcSet={mobileArt.src} width={mobileArt.width} height={mobileArt.height} />
          <img {...desktopImage} className={styles.art} />
        </picture>
        <div className={styles.stageGlow} aria-hidden="true" />
        <SalesDemo className={`${styles.hotspot} ${styles.animatedButton} ${styles.demoHotspot}`}
          style={position([605, 435, 192, 42], [531, 557, 174, 39])} />

        <SalesMenu whatsapp={whatsapp} positioner={{
          home: position([391, 14, 53, 50]),
          benefits: position([448, 14, 92, 50]),
          templates: position([544, 14, 90, 50]),
          plans: position([636, 14, 60, 50]),
          reviews: position([702, 14, 105, 50]),
          contact: position([833, 17, 166, 45], [647, 12, 269, 70]),
          gallery: position([53, 907, 220, 52], [53, 1156, 175, 44]),
        }} />

        <section aria-labelledby="sales-title">
          <div className={styles.screenReader}>
            <p>Chat Agenda · Artes Interativas de Agendamento</p>
            <h1 id="sales-title">Não é apenas uma arte bonita. É uma arte que agenda clientes.</h1>
            <p>Transforme sua arte em uma página interativa, moderna e profissional, que recebe agendamentos de forma rápida, prática e organizada.</p>
          </div>
          <Link href="/cadastro" className={`${styles.hotspot} ${styles.animatedButton} ${styles.desktopOnly}`} style={position([27, 489, 407, 59])}>
            <span className={styles.screenReader}>Quero meu Chat Agenda agora</span>
          </Link>
        </section>

        <section id="beneficios" className={styles.anchor} style={{ top: "43.8%" }} aria-labelledby="benefits-title">
          <div className={styles.screenReader}>
            <h2 id="benefits-title">Vantagens do Chat Agenda</h2>
            <ul>
              <li>Arte exclusiva e personalizada</li>
              <li>Agendamentos automatizados e agenda organizada</li>
              <li>Atendimento profissional</li>
              <li>Mais praticidade</li>
              <li>Visual moderno e atrativo</li>
              <li>Ideal para diversos serviços</li>
            </ul>
          </div>
        </section>

        <section id="templates" className={styles.anchor} style={{ top: "57.7%" }} aria-labelledby="template-title">
          <div className={styles.screenReader}>
            <h2 id="template-title">Template personalizado e estruturado de acordo com o seu negócio</h2>
            <p>Cada arte é desenvolvida com a identidade, cores, serviços e estilo do seu espaço.</p>
          </div>
        </section>

        <a href="https://pay.hotmart.com/K108916153Q" className={`${styles.hotspot} ${styles.animatedButton} ${styles.finalButton}`}
          style={position([505, 1244, 464, 89], [457, 1455, 433, 83])}>
          <span className={styles.screenReader}>Garanta agora o seu modelo Chat Agenda</span>
        </a>

        <p className={styles.screenReader}>Para manicures, pedicures, salões, estúdios de beleza, barbearias, estética, bem-estar e outros serviços.</p>
      </div>
    </main>
  );
}
