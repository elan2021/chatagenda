"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { slugFromName } from "../../lib/slug";
import { formatWhatsApp } from "../../lib/whatsapp";
import styles from "./public-profile.module.css";

export default function EstablishmentForm({ establishment, phone }) {
  const router = useRouter();
  const [slug, setSlug] = useState(establishment.slug);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const preview = slugFromName(slug);

  async function save(event) {
    event.preventDefault();
    setPending(true);
    setFeedback(null);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch("/api/estabelecimento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      setFeedback({ ok: response.ok, message: result.message });
      if (response.ok) {
        setSlug(result.slug);
        router.refresh();
      }
    } catch {
      setFeedback({ message: "Não foi possível salvar os dados. Tente novamente." });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={styles.profile} aria-labelledby="establishment-settings-title">
      <div className={styles.header}><h2 id="establishment-settings-title">Dados do estabelecimento</h2></div>
      <form onSubmit={save} aria-busy={pending}>
        <fieldset disabled={pending} className={styles.fields}>
          <div data-tour="business-identity">
            <label htmlFor="business-name">Nome do estabelecimento</label>
            <input id="business-name" name="name" autoComplete="organization" defaultValue={establishment.name} maxLength={100} required />
          </div>
          <div data-tour="business-owner">
            <label htmlFor="business-owner">Nome do proprietário</label>
            <input id="business-owner" name="owner" autoComplete="name" defaultValue={establishment.owner_name} maxLength={100} required />
          </div>
          <div data-tour="business-login">
            <label htmlFor="business-whatsapp">WhatsApp de acesso</label>
            <input id="business-whatsapp" name="whatsapp" type="tel" autoComplete="tel-national" defaultValue={formatWhatsApp(phone)} maxLength={24} aria-describedby="business-whatsapp-help" required />
            <p id="business-whatsapp-help">Informe o DDD. Este número é usado para entrar no painel.</p>
          </div>
          <div data-tour="business-slug">
            <label htmlFor="business-slug">Slug da página pública</label>
            <input id="business-slug" name="slug" value={slug} onChange={(event) => setSlug(event.target.value)} maxLength={100} aria-describedby="business-slug-help" required />
            <p id="business-slug-help">Endereço: <strong>/e/{preview}</strong>. Ao trocar o slug, o link anterior deixa de funcionar.</p>
          </div>
          <button type="submit" data-tour="business-save">{pending ? "Salvando…" : "Salvar dados do estabelecimento"}</button>
        </fieldset>
      </form>
      {feedback && <p className={feedback.ok ? "feedback success" : "feedback error"} role={feedback.ok ? "status" : "alert"}>{feedback.message}</p>}
    </section>
  );
}
