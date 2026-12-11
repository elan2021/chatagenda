"use client";

import { useImperativeHandle, useRef, useState } from "react";
import { formatBookingTime } from "../../../lib/booking-times";
import styles from "./public-page.module.css";

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC", day: "numeric", month: "long", year: "numeric",
});

function AppointmentGroup({ title, appointments }) {
  if (!appointments.length) return null;
  return (
    <section className={styles.lookupGroup}>
      <h3>{title}</h3>
      <ul className={styles.lookupList}>
        {appointments.map(({ service, day, start, end }) => (
          <li key={day + "-" + start}>
            <strong>{service}</strong>
            <span>{dateFormat.format(new Date(day + "T00:00:00Z"))} · {formatBookingTime(start)}–{formatBookingTime(end)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AppointmentLookup({ slug, controller }) {
  const trigger = useRef(null);
  const dialog = useRef(null);
  const request = useRef(null);
  const [whatsapp, setWhatsApp] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function open(source) {
    trigger.current = source;
    dialog.current.showModal();
  }

  useImperativeHandle(controller, () => ({ open }));

  async function lookup(event) {
    event.preventDefault();
    const controller = new AbortController();
    request.current = controller;
    setError("");
    setResult(null);
    setPending(true);
    try {
      const response = await fetch("/api/publico/" + encodeURIComponent(slug) + "/meus-agendamentos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsapp }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (response.ok) setResult(data.appointments);
      else setError(data.message);
    } catch {
      if (!controller.signal.aborted) setError("Não foi possível consultar agora. Tente novamente.");
    } finally {
      if (request.current === controller) setPending(false);
    }
  }

  function clear() {
    request.current?.abort();
    request.current = null;
    setPending(false);
    setWhatsApp("");
    setResult(null);
    setError("");
    trigger.current?.focus();
  }

  return (
    <>
      {!controller && <button type="button" className={styles.lookupTrigger} aria-haspopup="dialog" onClick={(event) => open(event.currentTarget)}>Consultar agendamentos</button>}
      <dialog ref={dialog} className={styles.bookingDialog} aria-labelledby="lookup-title" onClose={clear}>
        <header className={styles.dialogHeader}>
          <h2 id="lookup-title">Meus agendamentos</h2>
          <button type="button" className={styles.closeDialog} aria-label="Fechar consulta" onClick={() => dialog.current.close()}>×</button>
        </header>
        <div className={styles.dialogBody}>
          <form onSubmit={lookup} aria-busy={pending}>
            <fieldset className={styles.clientDetails} disabled={pending}>
              <div>
                <label htmlFor="lookup-whatsapp">WhatsApp usado no agendamento</label>
                <input id="lookup-whatsapp" type="tel" autoComplete="tel" placeholder="(11) 99999-9999" maxLength={24} value={whatsapp} onChange={(event) => {
                  setWhatsApp(event.target.value);
                  setResult(null);
                  setError("");
                }} required />
              </div>
              <button className={styles.bookingContinue} type="submit">{pending ? "Consultando…" : "Consultar"}</button>
            </fieldset>
          </form>
          {error && <p className={styles.slotNote} role="alert">{error}</p>}
          {result && <div aria-live="polite">
            {result.length === 0 ? <p className={styles.slotNote}>Nenhum agendamento encontrado para esse WhatsApp.</p> : (
              <>
                <AppointmentGroup title="Próximos" appointments={result.filter(({ upcoming }) => upcoming)} />
                <AppointmentGroup title="Anteriores" appointments={result.filter(({ upcoming }) => !upcoming)} />
              </>
            )}
          </div>}
        </div>
      </dialog>
    </>
  );
}
