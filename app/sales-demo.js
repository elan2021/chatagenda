"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./sales-demo.module.css";
import salesStyles from "./sales.module.css";

const services = [
  { name: "Manicure", duration: "40 min", price: "R$ 25,00" },
  { name: "Pedicure", duration: "45 min", price: "R$ 30,00" },
  { name: "Mão + Pé", duration: "75 min", price: "R$ 50,00" },
];
const availability = {
  "Terça-feira": ["09h30", "14h00", "14h30"],
  "Quarta-feira": ["10h00", "13h30", "16h00"],
};
const stepTitles = ["Escolha o serviço", "Escolha a data e o horário", "Confira os dados", "Agendamento confirmado!"];

export default function SalesDemo({ className, style }) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const title = useRef(null);
  const [step, setStep] = useState(0);
  const [service, setService] = useState("");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");

  function reset() {
    setStep(0);
    setService("");
    setDay("");
    setTime("");
  }

  function open(event) {
    trigger.current = event.currentTarget;
    reset();
    dialog.current.showModal();
    title.current.focus();
  }

  useEffect(() => {
    if (dialog.current.open) title.current.focus();
  }, [step]);

  return (
    <>
      <button type="button" className={className} style={style} aria-haspopup="dialog" onClick={open}>
        <span className={salesStyles.screenReader}>Agendar Agora · testar agendamento</span>
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="sales-demo-title"
        onClose={() => trigger.current?.focus()}>
        <header className={styles.header}>
          <p>Demonstração · Samara Nails</p>
          <button type="button" className={salesStyles.close} aria-label="Fechar demonstração" onClick={() => dialog.current.close()}>×</button>
        </header>
        <div className={styles.content}>
          <h2 id="sales-demo-title" tabIndex={-1} ref={title}>{stepTitles[step]}</h2>
          {step === 3 ? (
            <div className={styles.confirmation} role="status">
              <span className={styles.check} aria-hidden="true">✓</span>
              <strong>{service}</strong>
              <p>{day} às {time}</p>
              <button type="button" className={styles.primary} onClick={reset}>Testar novamente</button>
            </div>
          ) : (
            <form className={styles.form} onSubmit={(event) => { event.preventDefault(); setStep(step + 1); }}>
              {step === 0 && (
                <fieldset className={styles.options}>
                  <legend className={salesStyles.screenReader}>Serviços disponíveis</legend>
                  {services.map(({ name, duration, price }) => (
                    <label className={styles.option} key={name}>
                      <input type="radio" name="demo-service" value={name} checked={service === name}
                        onChange={() => setService(name)} required />
                      <span><strong>{name}</strong><small>{duration}</small></span>
                      <span>{price}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              {step === 1 && (
                <>
                  <label className={styles.field}>Dia do atendimento
                    <select value={day} required onChange={(event) => { setDay(event.target.value); setTime(""); }}>
                      <option value="">Selecione um dia</option>
                      {Object.keys(availability).map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                  {day && (
                    <fieldset className={styles.slots}>
                      <legend>Horários disponíveis</legend>
                      {availability[day].map((item) => (
                        <label className={styles.slot} key={item}>
                          <input type="radio" name="demo-time" value={item} checked={time === item}
                            onChange={() => setTime(item)} required />
                          <span>{item}</span>
                        </label>
                      ))}
                    </fieldset>
                  )}
                </>
              )}
              {step === 2 && (
                <dl className={styles.customer}>
                  <div><dt>Nome</dt><dd>Mariana Costa</dd></div>
                  <div><dt>WhatsApp</dt><dd>(11) 9••••-1234</dd></div>
                </dl>
              )}
              <div className={styles.actions}>
                {step > 0 && <button type="button" className={styles.back} onClick={() => setStep(step - 1)}>Voltar</button>}
                <button type="submit" className={styles.primary} disabled={(step === 0 && !service) || (step === 1 && !time)}>
                  {step === 2 ? "Confirmar simulação" : "Continuar"}
                </button>
              </div>
            </form>
          )}
          <p className={styles.note}>Demonstração com dados fictícios. Nenhuma reserva será criada.</p>
        </div>
      </dialog>
    </>
  );
}
