"use client";

import { useEffect, useRef, useState } from "react";
import AppointmentLookup from "./appointment-lookup";
import BookingDialog from "./booking-dialog";
import styles from "./public-page.module.css";

export default function CustomPublicPage({ html, slug, name, services, images, maps, preview }) {
  const frame = useRef(null);
  const booking = useRef(null);
  const lookup = useRef(null);
  const info = useRef(null);
  const infoTrigger = useRef(null);
  const [infoKind, setInfoKind] = useState(null);

  useEffect(() => {
    const iframe = frame.current;
    let dispose;
    let connectedDocument;

    function connect() {
      const document = iframe.contentDocument;
      if (!document?.body || document.URL !== "about:srcdoc" || document === connectedDocument) return;
      dispose?.();
      connectedDocument = document;
      const abort = new AbortController();
      const urls = [];

      function resize() {
        // Measure the content rather than the iframe viewport, which includes its current height.
        const height = Math.max(document.body.getBoundingClientRect().height, document.body.scrollHeight);
        iframe.style.height = Math.min(Math.max(Math.ceil(height), 1), 24000) + "px";
      }

      function click(event) {
        const source = event.target.closest?.("button[data-chatagenda-action]");
        const action = source?.dataset.chatagendaAction;
        if (!action) return;
        if (!preview && action === "book") booking.current?.open(source);
        else if (!preview && action === "lookup") lookup.current?.open(source);
        else {
          infoTrigger.current = source;
          setInfoKind(action);
          info.current.showModal();
        }
      }

      async function loadImage(element) {
        if (element.closest("[hidden]")) return;
        const source = images[element.dataset.chatagendaImage];
        if (!source) return;
        try {
          const response = await fetch(source, { signal: abort.signal });
          if (!response.ok) return;
          const blob = await response.blob();
          if (abort.signal.aborted || !/^image\/(jpeg|png|webp)$/.test(blob.type)) return;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          element.src = url;
        } catch {
          // The template's image region remains visible when an image is unavailable.
        }
      }

      const observer = new ResizeObserver(resize);
      observer.observe(document.body);
      document.addEventListener("click", click);
      document.addEventListener("load", resize, true);
      document.querySelectorAll("img[data-chatagenda-image]").forEach(loadImage);
      resize();
      dispose = () => {
        observer.disconnect();
        document.removeEventListener("click", click);
        document.removeEventListener("load", resize, true);
        abort.abort();
        urls.forEach((url) => URL.revokeObjectURL(url));
      };
    }

    iframe.addEventListener("load", connect);
    connect();
    return () => {
      iframe.removeEventListener("load", connect);
      dispose?.();
    };
  }, [html, images, preview]);

  const showMap = infoKind === "map";
  return (
    <main className={styles.templatePage}>
      {preview && <p className={styles.templatePreview} role="status">Prévia privada do rascunho. Sua página pública continua com o visual publicado.</p>}
      {/* No scripts run inside the iframe. The parent attaches only the Chat Agenda actions. */}
      <iframe ref={frame} sandbox="allow-same-origin" srcDoc={html} title={name} className={styles.templateFrame} />
      {!preview && <>
        <BookingDialog slug={slug} services={services} controller={booking} />
        <AppointmentLookup slug={slug} controller={lookup} />
      </>}
      <dialog ref={info} className={styles.bookingDialog} aria-labelledby="template-info-title" onClose={() => {
        infoTrigger.current?.focus();
        setInfoKind(null);
      }}>
        <header className={styles.dialogHeader}>
          <h2 id="template-info-title">{showMap ? "Onde estamos" : "Prévia do template"}</h2>
          <button type="button" className={styles.closeDialog} aria-label="Fechar" onClick={() => info.current.close()}>×</button>
        </header>
        <div className={styles.dialogBody}>
          {showMap ? <>
            {maps.embedded && <iframe className={styles.map} src={maps.embedded} title="Mapa do estabelecimento" referrerPolicy="no-referrer" />}
            {maps.google && <a className={styles.action} href={maps.google} target="_blank" rel="noopener noreferrer">Abrir no mapa</a>}
          </> : <p>{infoKind === "book"
            ? "Na página publicada, aqui o cliente escolhe o serviço, a data e o horário."
            : "Na página publicada, aqui o cliente consulta seus horários pelo WhatsApp."}</p>}
        </div>
      </dialog>
    </main>
  );
}
