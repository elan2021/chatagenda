"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTourServiceForm } from "./dashboard-tour";
import styles from "./services.module.css";

export default function ServiceForm({ professional }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const tourOpen = useTourServiceForm();
  const expanded = open || tourOpen;

  async function submit(event) {
    event.preventDefault();
    setFeedback(null);
    const data = new FormData(event.currentTarget);
    if (data.get("photo").size > 2 * 1024 * 1024) {
      setFeedback({ message: "Escolha uma foto de até 2 MB." });
      return;
    }
    setPending(true);

    try {
      const response = await fetch("/api/servicos", { method: "POST", body: data });
      const result = await response.json();
      setFeedback({ ok: response.ok, message: result.message });
      if (response.ok) {
        setOpen(false);
        router.refresh();
      }
    } catch {
      setFeedback({ message: "Não foi possível salvar o serviço. Tente novamente." });
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button className={styles.action} type="button" aria-expanded={expanded} aria-controls={expanded ? "new-service" : undefined} disabled={pending} data-tour="service-button" onClick={() => {
        setFeedback(null);
        setOpen(!open);
      }}>{expanded ? "Cancelar cadastro" : "Cadastrar serviço"}</button>
      {expanded && (
        <form id="new-service" className={styles.form} onSubmit={submit} aria-busy={pending}>
          <h2>Novo serviço</h2>
          <fieldset disabled={pending} className={styles.fields}>
            <div className={styles.full} data-tour="service-identity">
              <label htmlFor="service-name">Nome do serviço</label>
              <input id="service-name" name="name" placeholder="Ex.: Design de sobrancelhas" maxLength={100} required />
            </div>
            <div className={styles.full} data-tour="service-description">
              <label htmlFor="service-description">Descrição</label>
              <textarea id="service-description" name="description" rows={3} maxLength={1000} required />
            </div>
            <div className={styles.full} data-tour="service-photo">
              <label htmlFor="service-photo">Foto</label>
              <input id="service-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required aria-describedby="service-photo-help" />
              <p id="service-photo-help" className={styles.hint}>JPG, PNG ou WebP, até 2 MB.</p>
            </div>
            <div data-tour="service-duration">
              <label htmlFor="service-duration">Duração (minutos)</label>
              <input id="service-duration" name="duration" type="number" inputMode="numeric" min={1} max={1440} placeholder="45" required />
            </div>
            <div data-tour="service-price">
              <label htmlFor="service-price">Preço (R$)</label>
              <input id="service-price" name="price" inputMode="decimal" placeholder="75,00" maxLength={10} required />
            </div>
            <div className={styles.full} data-tour="service-professional">
              <label htmlFor="service-professional">Profissional</label>
              <input id="service-professional" value={professional} readOnly />
            </div>
            <button className={styles.action} type="submit" data-tour="service-save">{pending ? "Salvando…" : "Salvar serviço"}</button>
          </fieldset>
        </form>
      )}
      {feedback && <p className={feedback.ok ? "feedback success" : "feedback error"} role={feedback.ok ? "status" : "alert"}>{feedback.message}</p>}
    </div>
  );
}
