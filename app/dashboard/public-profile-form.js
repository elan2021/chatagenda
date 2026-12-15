"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./public-profile.module.css";

export default function PublicProfileForm({ slug, profile }) {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function save(event) {
    event.preventDefault();
    setPending(true);
    setFeedback(null);
    const form = event.currentTarget;
    try {
      const response = await fetch("/api/perfil-publico", { method: "POST", body: new FormData(form) });
      const result = await response.json();
      setFeedback({ ok: response.ok, message: result.message });
      if (response.ok) {
        form.elements.photo.value = "";
        form.elements.cover.value = "";
      }
    } catch {
      setFeedback({ message: "Não foi possível salvar a página pública. Tente novamente." });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={styles.profile} aria-labelledby="public-settings-title">
      <div className={styles.header}>
        <h2 id="public-settings-title">Página pública</h2>
        <Link href={`/e/${slug}`} data-tour="public-link">Ver página pública</Link>
      </div>
      <form onSubmit={save} aria-busy={pending}>
        <fieldset disabled={pending} className={styles.fields}>
          <div className={styles.wide} data-tour="public-cover">
            <label htmlFor="public-cover">Trocar capa</label>
            <input id="public-cover" type="file" name="cover" accept="image/jpeg,image/png,image/webp" aria-describedby="public-cover-help" />
            <p id="public-cover-help">Use uma imagem horizontal em JPG, PNG ou WebP, até 2 MB.</p>
          </div>
          <div className={styles.wide} data-tour="public-photo">
            <label htmlFor="public-photo">Logo ou foto do profissional</label>
            <input id="public-photo" type="file" name="photo" accept="image/jpeg,image/png,image/webp" />
            <p>JPG, PNG ou WebP, até 2 MB.</p>
          </div>
          <div className={styles.wide} data-tour="public-contact">
            <label htmlFor="public-contact">WhatsApp público com DDD</label>
            <input id="public-contact" type="tel" name="contact" defaultValue={profile?.contact} placeholder="(11) 99999-9999" maxLength={18} />
            <p>Usado nos cartões de agendamento da página pública.</p>
          </div>
          <div className={styles.wide} data-tour="public-address">
            <label htmlFor="public-address">Endereço completo</label>
            <input id="public-address" name="address" defaultValue={profile?.address} maxLength={300} autoComplete="street-address" placeholder="Rua, número, cidade, UF e CEP" aria-describedby="public-address-help" />
            <p id="public-address-help">Ao salvar, buscamos a localização desse endereço para mostrar no mapa.</p>
          </div>
          <button type="submit" data-tour="public-save">{pending ? "Salvando…" : "Salvar página pública"}</button>
        </fieldset>
      </form>
      {feedback && <p className={feedback.ok ? "feedback success" : "feedback error"} role={feedback.ok ? "status" : "alert"}>{feedback.message}</p>}
    </section>
  );
}
