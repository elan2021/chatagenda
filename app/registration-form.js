"use client";

import { useState } from "react";
import { slugFromName } from "../lib/slug";
import { formatWhatsApp } from "../lib/whatsapp";

export default function RegistrationForm() {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsApp] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const slug = slugFromName(name);

  async function register(event) {
    event.preventDefault();
    setFeedback(null);
    setPending(true);
    const data = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/cadastro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      const result = await response.json();
      setFeedback({ ok: response.ok, message: result.message });
    } catch {
      setFeedback({ ok: false, message: "Não foi possível concluir o cadastro. Tente novamente." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={register} aria-busy={pending}>
      <fieldset disabled={pending}>
        <label htmlFor="name">Nome do estabelecimento</label>
        <input id="name" name="name" autoComplete="organization" placeholder="Ex.: Studio Bella" maxLength={100} required value={name} onChange={(event) => setName(event.target.value)} />

        <div className="label-row">
          <label htmlFor="slug">Slug do estabelecimento</label>
          <span className="auto-label">Automático</span>
        </div>
        <div className="slug-field">
          <span className="slug-prefix" aria-hidden="true">/</span>
          <input id="slug" placeholder="studio-bella" value={slug} readOnly aria-describedby="slug-hint" />
        </div>
        <p className="hint" id="slug-hint">Gerado a partir do nome, sem acentos ou espaços.</p>

        <label htmlFor="owner">Nome do proprietário</label>
        <input id="owner" name="owner" autoComplete="name" placeholder="Ex.: Ana Martins" maxLength={100} required />

        <label htmlFor="whatsapp">WhatsApp</label>
        <div className="phone-field">
          <span className="phone-prefix" aria-hidden="true">+55</span>
          <input id="whatsapp" name="whatsapp" type="tel" autoComplete="tel-national" placeholder="(11) 99999-9999" required value={whatsapp} onChange={(event) => setWhatsApp(formatWhatsApp(event.target.value))} />
        </div>

        <button type="submit" disabled={feedback?.ok}>{pending ? "Cadastrando…" : feedback?.ok ? "Cadastro concluído" : "Cadastrar estabelecimento"}</button>
      </fieldset>
      {feedback && <p className={feedback.ok ? "feedback success" : "feedback error"} role={feedback.ok ? "status" : "alert"}>{feedback.message}</p>}
    </form>
  );
}
