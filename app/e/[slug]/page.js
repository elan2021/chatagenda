import Image from "next/image";
import { notFound } from "next/navigation";
import { findEstablishmentBySlug } from "../../../lib/establishments";
import { getPublicProfile } from "../../../lib/public-profile";
import { listServices } from "../../../lib/services";
import { getCurrentEstablishment } from "../../../lib/current-establishment";
import { renderPublicTemplate } from "../../../lib/public-template";
import { getTemplateHtml } from "../../../lib/public-template-storage";
import BookingDialog from "./booking-dialog";
import AppointmentLookup from "./appointment-lookup";
import CustomPublicPage from "./custom-public-page";
import styles from "./public-page.module.css";

const defaultImage = "/chat-agenda.png";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const establishment = await findEstablishmentBySlug(slug);
  return { title: establishment ? establishment.name + " | Chat Agenda" : "Página não encontrada | Chat Agenda" };
}

function mapLinks(profile) {
  const lat = profile?.latitude;
  const lng = profile?.longitude;
  const hasPin = Number.isFinite(lat) && Number.isFinite(lng);
  const query = profile?.address || (hasPin ? lat + "," + lng : null);
  if (!query) return { google: null, embedded: null };
  const google = "https://www.google.com/maps/search/?" + new URLSearchParams({ api: "1", query });
  const embedded = "https://maps.google.com/maps?" + new URLSearchParams({ q: query, output: "embed", z: "17" });
  return { google, embedded };
}

export default async function PublicPage({ params, searchParams }) {
  const { slug } = await params;
  const establishment = await findEstablishmentBySlug(slug);
  if (!establishment) notFound();
  const preview = (await searchParams).template === "previa";
  if (preview && (await getCurrentEstablishment()).establishment?.id !== establishment.id) notFound();
  const [profile, services, template] = await Promise.all([
    getPublicProfile(establishment.id), listServices(establishment.id), getTemplateHtml(establishment.id, preview),
  ]);
  if (preview && !template) notFound();
  const image = "/api/publico/" + encodeURIComponent(slug) + "/imagem";
  const cover = profile?.cover_revision ? image + "?tipo=capa&v=" + encodeURIComponent(profile.cover_revision)
    : services.length ? image + "?tipo=capa" : defaultImage;
  const maps = mapLinks(profile);
  const bookingServices = services.map(({ id, name, duration_minutes, price_cents }) => ({
    id: String(id), name, duration: duration_minutes, cents: price_cents,
  }));
  const avatar = profile?.has_photo ? image : defaultImage;

  if (template) {
    const html = renderPublicTemplate(template, { establishment, profile, hasMap: Boolean(maps.embedded) });
    return <CustomPublicPage html={html} name={establishment.name} slug={slug} services={bookingServices}
      images={{ cover, avatar }} maps={maps} preview={preview} />;
  }

  return (
    <main className={styles.page}>
      <div className={styles.wrapper}>
        <header className={styles.hero}>
          <Image src={cover} alt="" fill unoptimized sizes="(max-width: 1180px) 100vw, 1180px" preload className={styles.cover} />
          <div className={styles.identity}>
            <div className={styles.avatar}>
              <Image src={avatar} alt={profile?.has_photo ? "Foto ou logo profissional" : "Chat Agenda"} fill unoptimized sizes="110px" />
            </div>
            <div>
              <h1>{establishment.name}</h1>
              <p>{establishment.owner_name}</p>
            </div>
          </div>
        </header>
        <div className={styles.cards}>
          <section className={styles.primaryCard}>
            <span className={styles.icon} aria-hidden="true">▦</span>
            <h2>Agende agora</h2>
            <p>Escolha o serviço, a data e o horário do seu atendimento.</p>
            <BookingDialog slug={slug} services={bookingServices} />
          </section>
          <section className={styles.card}>
            <span className={styles.icon} aria-hidden="true">▤</span>
            <h2>Meus agendamentos</h2>
            <p>Use seu WhatsApp para consultar os horários que você marcou.</p>
            <AppointmentLookup slug={slug} />
          </section>
          <section className={styles.card}>
            <span className={styles.icon} aria-hidden="true">⌖</span>
            <h2>Onde estamos</h2>
            {profile?.address ? <address className={styles.address}>{profile.address}</address> :
              <p>{maps.embedded ? "Confira nossa localização no mapa." : "Endereço ainda não informado."}</p>}
            {maps.embedded && <>
              <iframe className={styles.map} src={maps.embedded} title="Mapa do estabelecimento" loading="eager" referrerPolicy="no-referrer" />
              <p className={styles.mapHint}>O pin é uma referência de localização.</p>
            </>}
            {maps.google && <a className={styles.action} href={maps.google} target="_blank" rel="noopener noreferrer">Abrir no mapa</a>}
          </section>
        </div>
      </div>
    </main>
  );
}
