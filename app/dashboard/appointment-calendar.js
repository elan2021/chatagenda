import Link from "next/link";
import { appointmentCountsByDay, appointmentsForDay } from "../../lib/appointments";
import AppointmentList from "./appointment-list";
import styles from "./appointment-calendar.module.css";

const timezone = "America/Sao_Paulo";
const dateKey = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone });
const monthLabel = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" });
const dayLabel = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", dateStyle: "full" });
const dayOfWeek = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long" });
const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function calendarUrl(date) {
  return "/dashboard?secao=agendamentos&dia=" + date.toISOString().slice(0, 10);
}

function selectDate(value, today) {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return today;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.valueOf()) && date.toISOString().startsWith(value) ? date : today;
}

export default async function AppointmentCalendar({ day, establishmentId }) {
  const today = new Date(dateKey.format(new Date()) + "T00:00:00Z");
  const selected = selectDate(day, today);
  const year = selected.getUTCFullYear();
  const month = selected.getUTCMonth();
  const start = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cellCount = Math.ceil((start + length) / 7) * 7;
  const dateForCell = (index) => new Date(Date.UTC(year, month, index - start + 1));
  const [appointments, counts] = await Promise.all([
    appointmentsForDay(establishmentId, selected.toISOString().slice(0, 10)),
    appointmentCountsByDay(establishmentId, dateForCell(0).toISOString().slice(0, 10),
      dateForCell(cellCount - 1).toISOString().slice(0, 10)),
  ]);

  return (
    <div className={styles.layout}>
      <section className={styles.calendar} aria-labelledby="calendar-month">
        <header className={styles.toolbar}>
          <h2 id="calendar-month">{monthLabel.format(selected)}</h2>
          <nav className={styles.controls} aria-label="Navegar pelo calendário" data-tour="calendar-controls">
            <Link className={styles.arrow} href={calendarUrl(new Date(Date.UTC(year, month - 1, 1)))} aria-label="Mês anterior"><span aria-hidden="true">‹</span></Link>
            <Link className={styles.todayButton} href={calendarUrl(today)}>Hoje</Link>
            <Link className={styles.arrow} href={calendarUrl(new Date(Date.UTC(year, month + 1, 1)))} aria-label="Próximo mês"><span aria-hidden="true">›</span></Link>
          </nav>
        </header>
        <div className={styles.weekdays} aria-hidden="true">
          {weekdays.map((name) => <span key={name}>{name}</span>)}
        </div>
        <ul className={styles.days} aria-label="Dias do calendário" data-tour="calendar-days">
          {Array.from({ length: cellCount }, (_, index) => {
            const date = dateForCell(index);
            const active = date.valueOf() === selected.valueOf();
            const isToday = date.valueOf() === today.valueOf();
            const count = counts.get(date.toISOString().slice(0, 10)) ?? 0;
            const appointmentLabel = count ? `, ${count} ${count === 1 ? "agendamento" : "agendamentos"}` : "";
            return (
              <li key={date.toISOString()}>
                <Link href={calendarUrl(date)} prefetch={false} scroll={false} className={styles.day} data-adjacent={date.getUTCMonth() !== month} data-today={isToday} aria-current={active ? "date" : undefined} aria-label={dayLabel.format(date) + (isToday ? ", hoje" : "") + appointmentLabel}>
                  <span className={styles.dayNumber}>{date.getUTCDate()}</span>
                  {count > 0 && <span className={styles.bookingPin} aria-hidden="true" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <section className={styles.agenda} aria-labelledby="day-title" data-tour="day-agenda">
        <header className={styles.agendaHeader}>
          <span className={styles.dateTile} aria-hidden="true">{selected.getUTCDate()}</span>
          <div>
            <p>Agenda do dia</p>
            <h2 id="day-title">{dayOfWeek.format(selected)}</h2>
          </div>
        </header>
        {appointments.length > 0 ? <AppointmentList appointments={appointments} /> : <div className={styles.empty}>
          <span className={styles.calendarIcon} aria-hidden="true" />
          <p>Nenhum agendamento para exibir nesta data.</p>
        </div>}
      </section>
    </div>
  );
}
