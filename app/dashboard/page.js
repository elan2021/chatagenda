import Link from "next/link";
import { redirect } from "next/navigation";
import { endSession, getCurrentEstablishment } from "../../lib/current-establishment";
import AppointmentCalendar from "./appointment-calendar";
import Services from "./services";
import { getPublicProfile } from "../../lib/public-profile";
import { getTemplateStatus } from "../../lib/public-template-storage";
import PublicProfileForm from "./public-profile-form";
import PublicTemplateForm from "./public-template-form";
import EstablishmentForm from "./establishment-form";
import { appointmentsForDay } from "../../lib/appointments";
import { bookingClockMinute, bookingDateRange } from "../../lib/booking-times";
import AppointmentList from "./appointment-list";
import DashboardTour, { TourLauncher } from "./dashboard-tour";
import styles from "./dashboard.module.css";

export const metadata = { title: "Dashboard | Chat Agenda" };

const sections = [
  { key: "dashboard", label: "Dashboard", symbol: "▦" },
  { key: "agendamentos", label: "Agendamentos", symbol: "▤" },
  { key: "servicos", label: "Serviços", symbol: "✦" },
  { key: "configuracoes", label: "Configurações", symbol: "⚙" },
];

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long",
});

async function logout() {
  "use server";
  await endSession();
  redirect("/login");
}

function initials(name) {
  return name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toLocaleUpperCase("pt-BR");
}

async function Appointments({ establishmentId }) {
  const now = new Date();
  const { today } = bookingDateRange(now);
  const remaining = (await appointmentsForDay(establishmentId, today)).filter((appointment) => appointment.start_minute >= bookingClockMinute(now));
  return (
    <section className={styles.card} aria-labelledby="appointment-title" data-tour="today-bookings">
      <div className={styles.cardHeader}>
        <h2 id="appointment-title">Próximos agendamentos</h2>
        <span className={styles.dateBadge}>Hoje</span>
      </div>
      {remaining.length > 0 ? <AppointmentList appointments={remaining} /> : <div className={styles.empty}>
        <span className={styles.emptyIcon} aria-hidden="true">▤</span>
        <strong>Nenhum próximo agendamento hoje</strong>
      </div>}
    </section>
  );
}

function Accounting() {
  return (
    <section className={styles.card} aria-labelledby="accounts-title" data-tour="accounting">
      <div className={styles.cardHeader}>
        <h2 id="accounts-title">Contabilidade</h2>
        <span className={styles.dateBadge}>Hoje</span>
      </div>
      <dl className={styles.metrics}>
        {["Receitas", "Despesas", "Saldo"].map((label) => (
          <div key={label}><dt>{label}</dt><dd aria-label="Sem dados">—</dd></div>
        ))}
      </dl>
      <p className={styles.muted}>Aguardando dados financeiros.</p>
    </section>
  );
}

export default async function Dashboard({ searchParams }) {
  const { phone, establishment } = await getCurrentEstablishment();
  if (!phone) redirect("/login");

  if (!establishment) redirect("/login?cadastro=ausente");
  const { secao, dia } = await searchParams;
  const current = sections.find(({ key }) => key === secao) ?? sections[0];
  const [publicProfile, publicTemplate] = current.key === "configuracoes" ? await Promise.all([
    getPublicProfile(establishment.id), getTemplateStatus(establishment.id),
  ]) : [];

  return (
    <DashboardTour section={current.key}>
      <div className={styles.dashboard}>
        <header className={styles.navbar}>
          <Link className={styles.brand} href="/dashboard" data-tour="brand">
            <span className={styles.brandIcon} aria-hidden="true">{initials(establishment.name)}</span>
            <span>{establishment.name}</span>
          </Link>
          <div className={styles.userArea} data-tour="user">
            <span className={styles.avatar} aria-hidden="true">{initials(establishment.owner_name)}</span>
            <div className={styles.userDetails}><strong>{establishment.owner_name}</strong><span>Proprietário</span></div>
            <form action={logout}><button className={styles.logout} type="submit">Sair</button></form>
          </div>
        </header>
        <div className={styles.workspace}>
          <aside className={styles.sidebar}>
            <nav aria-label="Navegação principal" data-tour="navigation">
              {sections.map(({ key, label, symbol }) => (
                <Link key={key} href={key === "dashboard" ? "/dashboard" : "/dashboard?secao=" + key} aria-current={key === current.key ? "page" : undefined}>
                  <span aria-hidden="true">{symbol}</span>{label}
                </Link>
              ))}
            </nav>
          </aside>
          <main className={styles.content}>
            <div className={styles.heading}>
              <div className={styles.headingRow}>
                <h1>{current.label}<span>.</span></h1>
                <TourLauncher />
              </div>
              {current.key === "dashboard" && <p>{dateFormat.format(new Date())}</p>}
            </div>
            {current.key === "dashboard" && <div className={styles.cards}><Accounting /><Appointments establishmentId={establishment.id} /></div>}
            {current.key === "agendamentos" && <AppointmentCalendar day={dia} establishmentId={establishment.id} />}
            {current.key === "servicos" && <Services establishment={establishment} />}
            {current.key === "configuracoes" && (
              <>
                <EstablishmentForm establishment={{ name: establishment.name, owner_name: establishment.owner_name, slug: establishment.slug }} phone={phone} />
                <PublicProfileForm slug={establishment.slug} profile={publicProfile} />
                <PublicTemplateForm slug={establishment.slug} initialTemplate={publicTemplate} />
              </>
            )}
          </main>
        </div>
      </div>
    </DashboardTour>
  );
}
