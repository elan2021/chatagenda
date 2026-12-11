"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import styles from "./sales.module.css";

const headings = {
  plans: "Planos do Chat Agenda",
  reviews: "Depoimentos",
  contact: "Fale com o Chat Agenda",
  gallery: "Veja alguns exemplos",
};

export default function SalesMenu({ whatsapp, positioner }) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const [panel, setPanel] = useState("contact");

  function open(event, section) {
    trigger.current = event.currentTarget;
    setPanel(section);
    dialog.current.showModal();
  }

  function panelButton(section, label, { animated = false, desktopOnly = false } = {}) {
    return (
      <button type="button" aria-haspopup="dialog" style={positioner[section]}
        className={[styles.hotspot, animated && styles.animatedButton, desktopOnly && styles.desktopOnly].filter(Boolean).join(" ")}
        onClick={(event) => open(event, section)}>
        <span className={styles.screenReader}>{label}</span>
      </button>
    );
  }

  return (
    <>
      <nav aria-label="Página de vendas">
        <a className={`${styles.hotspot} ${styles.desktopOnly}`} style={positioner.home} href="#inicio"><span className={styles.screenReader}>Início</span></a>
        <a className={`${styles.hotspot} ${styles.desktopOnly}`} style={positioner.benefits} href="#beneficios"><span className={styles.screenReader}>Benefícios</span></a>
        <a className={`${styles.hotspot} ${styles.desktopOnly}`} style={positioner.templates} href="#templates"><span className={styles.screenReader}>Templates</span></a>
        {panelButton("plans", "Planos", { desktopOnly: true })}
        {panelButton("reviews", "Depoimentos", { desktopOnly: true })}
        {whatsapp ? (
          <a className={`${styles.hotspot} ${styles.animatedButton}`} style={positioner.contact} href={whatsapp} target="_blank" rel="noopener noreferrer">
            <span className={styles.screenReader}>Fale Conosco pelo WhatsApp</span>
          </a>
        ) : panelButton("contact", "Fale Conosco", { animated: true })}
      </nav>
      {panelButton("gallery", "Veja alguns exemplos")}

      <dialog ref={dialog} className={styles.dialog} aria-labelledby="sales-dialog-title"
        onClose={() => trigger.current?.focus()}>
        <header className={styles.dialogHeader}>
          <h2 id="sales-dialog-title">{headings[panel]}</h2>
          <button type="button" className={styles.close} aria-label="Fechar" onClick={() => dialog.current.close()}>×</button>
        </header>
        {panel === "gallery" || panel === "reviews" ? (
          <>
            <p>{panel === "reviews" ? "Os depoimentos ainda serão publicados. Conheça páginas que já usam o Chat Agenda." : "Veja como os agendamentos funcionam em páginas publicadas."}</p>
            <div className={styles.dialogActions}>
              <Link href="/e/karla">Ver página da Karla</Link>
              <Link href="/e/ariane">Ver página da Ariane</Link>
            </div>
          </>
        ) : (
          <>
            <p>{panel === "plans" ? "Comece criando a página do seu negócio com catálogo de serviços e agendamento online." : "Crie sua conta para montar sua página de agendamento ou acesse seu painel."}</p>
            <div className={styles.dialogActions}>
              <Link href="/cadastro">Criar minha conta</Link>
              {whatsapp && panel === "plans"
                ? <a href={whatsapp} target="_blank" rel="noopener noreferrer">Consultar planos pelo WhatsApp</a>
                : <Link href="/login">Entrar no meu painel</Link>}
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
