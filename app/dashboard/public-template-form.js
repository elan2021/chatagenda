"use client";

import { useState } from "react";
import { maxTemplateBytes, maxTemplateMegabytes, templateSizeMessage } from "../../lib/public-template-limits";
import styles from "./public-profile.module.css";

export default function PublicTemplateForm({ slug, initialTemplate }) {
  const [template, setTemplate] = useState(initialTemplate);
  const [pending, setPending] = useState("");
  const [feedback, setFeedback] = useState(null);
  const previewUrl = "/e/" + encodeURIComponent(slug) + "?template=previa";
  const hasDraftChanges = template?.draft_revision && template.draft_revision !== template.published_revision;

  async function submit(action, file) {
    setPending(action);
    setFeedback(null);
    try {
      const response = await fetch("/api/template-publico", {
        method: "POST",
        headers: { "X-ChatAgenda-Template": "1", "Content-Type": file ? "text/html" : "application/json" },
        body: file ?? JSON.stringify({ action, revision: template?.draft_revision }),
      });
      const result = await response.json();
      setFeedback({ ok: response.ok, message: result.message });
      if (response.ok) setTemplate(result.template);
      return response.ok;
    } catch {
      setFeedback({ ok: false, message: "Não foi possível atualizar o template. Tente novamente." });
      return false;
    } finally {
      setPending("");
    }
  }

  async function upload(event) {
    event.preventDefault();
    const field = event.currentTarget.elements.template;
    const file = field.files[0];
    if (!file || !/\.html?$/i.test(file.name) || file.size > maxTemplateBytes) {
      setFeedback({ ok: false, message: templateSizeMessage });
      return;
    }
    if (await submit("upload", file)) field.value = "";
  }

  return (
    <section className={styles.profile} aria-labelledby="public-template-title" aria-busy={Boolean(pending)}>
      <div className={styles.header} data-tour="template-status">
        <h2 id="public-template-title">Template da página pública</h2>
        <span className={styles.templateStatus}>{template?.published_revision ? "Template publicado" : "Visual padrão ativo"}</span>
      </div>
      <form onSubmit={upload} data-tour="template-upload">
        <fieldset className={styles.fields} disabled={Boolean(pending)}>
          <div className={styles.wide}>
            <label htmlFor="public-template-file">Arquivo do template</label>
            <input id="public-template-file" type="file" name="template" accept=".html,.htm,text/html" aria-describedby="public-template-help" required />
            <p id="public-template-help">HTML com CSS no próprio arquivo, até {maxTemplateMegabytes} MB. Inclua as marcações <code>{"{{agendar_agora}}"}</code>, <code>{"{{meus_agendamentos}}"}</code> e <code>{"{{localizacao}}"}</code>.</p>
          </div>
          <button type="submit">{pending === "upload" ? "Enviando…" : "Salvar como rascunho"}</button>
        </fieldset>
      </form>
      {template?.draft_revision && <div className={styles.templateActions} data-tour="template-actions">
        <a href={previewUrl} target="_blank" rel="noopener noreferrer">Abrir prévia</a>
        {hasDraftChanges && <button type="button" disabled={Boolean(pending)} onClick={() => submit("publish")}>
          {pending === "publish" ? "Publicando…" : "Publicar template"}
        </button>}
        {template.published_revision && <button type="button" className={styles.templateSecondary} disabled={Boolean(pending)} onClick={() => submit("restore")}>
          {pending === "restore" ? "Restaurando…" : "Restaurar visual padrão"}
        </button>}
      </div>}
      {feedback && <p className={feedback.ok ? "feedback success" : "feedback error"} role={feedback.ok ? "status" : "alert"}>{feedback.message}</p>}
    </section>
  );
}
