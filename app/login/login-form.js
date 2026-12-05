"use client";

import { useState } from "react";
import { formatWhatsApp } from "../../lib/whatsapp";

export default function LoginForm({ enabled, testCode }) {
  const [whatsapp, setWhatsApp] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState("request");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const verifying = step === "verify";

  async function submit(event) {
    event.preventDefault();
    setError("");
    setPending(true);

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step, whatsapp, code }),
      });
      if (!response.ok) {
        const result = await response.json();
        if (response.status === 410) setStep("request");
        setError(result.message);
        return;
      }
      if (verifying) {
        window.location.replace("/dashboard");
      } else {
        setCode("");
        setStep("verify");
      }
    } catch {
      setError("Não foi possível concluir a solicitação. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  if (!enabled) return <p className="feedback error" role="status">O login por WhatsApp ainda está em configuração.</p>;

  return (
    <form onSubmit={submit} aria-busy={pending}>
      <fieldset disabled={pending}>
        {verifying ? (
          <>
            <p className="test-code" id="test-code">{testCode ? <>Código de teste <strong>{testCode}</strong><br />Nenhuma mensagem será enviada pelo WhatsApp.</> :
              "Se o número estiver cadastrado, você receberá o código pelo WhatsApp."}</p>
            <label htmlFor="code">Código de 6 dígitos</label>
            <input key="code" id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" placeholder="000000" required aria-describedby="test-code" className="otp-input" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} />
            <button type="submit">Confirmar código</button>
            <button className="button-link" type="button" onClick={() => { setStep("request"); setError(""); }}>Alterar WhatsApp</button>
          </>
        ) : (
          <>
            <label htmlFor="login-whatsapp">WhatsApp</label>
            <div className="phone-field">
              <span className="phone-prefix" aria-hidden="true">+55</span>
              <input id="login-whatsapp" type="tel" autoComplete="tel-national" placeholder="(11) 99999-9999" required value={whatsapp} onChange={(event) => setWhatsApp(formatWhatsApp(event.target.value))} />
            </div>
            <button type="submit">Solicitar código</button>
          </>
        )}
      </fieldset>
      {error && <p className="feedback error" role="alert">{error}</p>}
    </form>
  );
}
