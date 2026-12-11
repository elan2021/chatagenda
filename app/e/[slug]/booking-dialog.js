"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { bookingDateRange } from "../../../lib/booking-times";
import { formatWhatsApp } from "../../../lib/whatsapp";
import styles from "./public-page.module.css";

const price = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export default function BookingDialog({ slug, services, controller }) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const requestKey = useRef(null);
  const [serviceId, setServiceId] = useState("");
  const [day, setDay] = useState("");
  const [hour, setHour] = useState("");
  const [now, setNow] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [availability, setAvailability] = useState(null);
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const service = services.find(({ id }) => id === serviceId);
  const range = now ? bookingDateRange(now) : null;
  const endpoint = "/api/publico/" + encodeURIComponent(slug) + "/agendamentos";
  const lookup = serviceId && day ? endpoint + "?" + new URLSearchParams({ servico: serviceId, dia: day }) : "";
  const current = availability?.lookup === lookup && availability?.revision === revision ? availability : null;
  const times = current?.times ?? [];
  const ready = times.includes(hour);

  useEffect(() => {
    if (!lookup) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(lookup, { signal: controller.signal, cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        setAvailability({ lookup, revision, times: data.times });
      } catch (failure) {
        if (!controller.signal.aborted) setAvailability({ lookup, revision, error: failure.message });
      }
    }
    load();
    return () => controller.abort();
  }, [lookup, revision]);

  function open(source) {
    trigger.current = source;
    setNow(new Date());
    dialog.current.showModal();
  }

  useImperativeHandle(controller, () => ({ open }));

  function selectService(event) {
    setServiceId(event.target.value);
    setDay("");
    setHour("");
    setNow(new Date());
    setError("");
  }

  function selectDay(event) {
    setDay(event.target.value);
    setHour("");
    setNow(new Date());
    setError("");
  }

  function selectTime(time) {
    if (time !== hour) requestKey.current = crypto.randomUUID();
    setHour(time);
    setError("");
  }

  async function book(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    const body = { serviceId, day, hour, phone, name, key: requestKey.current };
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const booking = await response.json();
      if (!response.ok) {
        setError(booking.message);
        if (response.status === 409) {
          setHour("");
          setRevision((value) => value + 1);
        }
        return;
      }
      setResult(booking);
    } catch {
      setError("Não foi possível confirmar o agendamento. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {!controller && <button type="button" className={styles.bookingTrigger} aria-haspopup="dialog" onClick={(event) => open(event.currentTarget)}>Agendar agora</button>}
      <dialog ref={dialog} className={styles.bookingDialog} aria-labelledby="booking-title" onCancel={(event) => { if (pending) event.preventDefault(); }} onClose={() => trigger.current?.focus()}>
        <header className={styles.dialogHeader}>
          <h2 id="booking-title">Agende seu atendimento</h2>
          <button type="button" className={styles.closeDialog} aria-label="Fechar agendamento" disabled={pending} onClick={() => dialog.current.close()}>×</button>
        </header>
        <div className={styles.dialogBody}>
          {result ? (
            <div className={styles.dialogFooter} role="status">
              <strong>Agendamento confirmado!</strong>
              <p>{service?.name} · {day.split("-").reverse().join("/")} às {hour} · Código {result.id}</p>
              {result.accepted && <p>O WhatsApp aceitou a notificação para envio.</p>}
              {result.whatsappUrl && <a className={styles.bookingContinue} href={result.whatsappUrl} target="_blank" rel="noopener noreferrer">Avisar pelo WhatsApp</a>}
              {!result.accepted && !result.whatsappUrl && <p>O estabelecimento não cadastrou um WhatsApp público para receber o aviso.</p>}
              <button className={styles.newBooking} type="button" onClick={() => {
                setResult(null); setServiceId(""); setDay(""); setHour(""); setName(""); setPhone(""); setNow(new Date());
              }}>Fazer outro agendamento</button>
            </div>
          ) : services.length ? (
            <>
              <div>
                <label htmlFor="booking-service">Serviço</label>
                <select id="booking-service" value={serviceId} onChange={selectService} disabled={pending}>
                  <option value="">Selecione um serviço</option>
                  {services.map(({ id, name, duration, cents }) => (
                    <option key={id} value={id}>{name} · {duration} min · {price.format(cents / 100)}</option>
                  ))}
                </select>
              </div>
              {service && (
                <div>
                  <label htmlFor="booking-date">Data</label>
                  <input id="booking-date" type="date" value={day} min={range?.today} max={range?.lastDay} onChange={selectDay} disabled={pending} />
                </div>
              )}
              {service && day && (
                <fieldset>
                  <legend>Horários disponíveis</legend>
                  {!current ? <p className={styles.slotNote} role="status">Carregando horários…</p> :
                    current.error ? <div><p className={styles.slotNote} role="alert">{current.error}</p><button type="button" className={styles.newBooking} onClick={() => setRevision((value) => value + 1)}>Tentar novamente</button></div> :
                    times.length ? <div className={styles.slots}>
                    {times.map((time) => (
                      <button key={time} type="button" disabled={pending} aria-pressed={time === hour} onClick={() => selectTime(time)}>{time}</button>
                    ))}
                  </div> : <p className={styles.slotNote} role="status">Nenhum horário para esta data. Escolha outro dia.</p>}
                </fieldset>
              )}
              {ready && <form onSubmit={book} aria-busy={pending}>
                <fieldset className={styles.clientDetails} disabled={pending}>
                  <div><label htmlFor="booking-name">Nome do cliente</label><input id="booking-name" name="name" autoComplete="name" maxLength={100} value={name} onChange={(event) => setName(event.target.value)} required /></div>
                  <div><label htmlFor="booking-phone">WhatsApp do cliente</label><input id="booking-phone" type="tel" autoComplete="tel-national" placeholder="(11) 99999-9999" value={phone} onChange={(event) => setPhone(formatWhatsApp(event.target.value))} required /></div>
                  <p className={styles.slotNote}>O WhatsApp informado será usado para enviar lembretes deste agendamento.</p>
                  <button className={styles.bookingContinue} type="submit">{pending ? "Agendando…" : "Agendar"}</button>
                </fieldset>
              </form>}
              {error && <p className={styles.slotNote} role="alert">{error}</p>}
            </>
          ) : <p className={styles.slotNote}>Este estabelecimento ainda não cadastrou serviços para agendar.</p>}
        </div>
      </dialog>
    </>
  );
}
