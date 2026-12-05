import Image from "next/image";

export default function BrandPanel() {
  return (
    <section className="brand-panel" aria-label="Chat Agenda">
      <div className="artwork">
        <Image src="/chat-agenda.png" alt="Logo Chat Agenda" width={1536} height={1024} preload sizes="(max-width: 800px) 90vw, 526px" />
      </div>
      <div className="brand-copy">
        <span className="brand-line" aria-hidden="true" />
        <p>Seu negócio merece<br />uma <em>agenda cheia e organizada.</em></p>
      </div>
    </section>
  );
}
