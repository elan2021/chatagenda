import { formatBookingTime } from "../../lib/booking-times";
import { formatWhatsApp } from "../../lib/whatsapp";
import styles from "./dashboard.module.css";

export default function AppointmentList({ appointments }) {
  return (
    <ol className={styles.appointmentList}>
      {appointments.map((appointment) => (
        <li key={appointment.id}>
          <span className={styles.appointmentTime}>{formatBookingTime(appointment.start_minute)}–{formatBookingTime(appointment.end_minute)}</span>
          <div>
            <strong>{appointment.service_name}</strong>
            <p>{appointment.client_name}</p>
            <a href={"https://wa.me/55" + appointment.client_whatsapp} target="_blank" rel="noopener noreferrer">+55 {formatWhatsApp(appointment.client_whatsapp)}</a>
          </div>
        </li>
      ))}
    </ol>
  );
}
