import { appointmentsForDay, markWhatsAppAccepted, reserveAppointment } from "../../../../../lib/appointments";
import { bookingTimes, minuteOfDay } from "../../../../../lib/booking-times";
import { notifyBooking } from "../../../../../lib/booking-whatsapp";
import { findEstablishmentBySlug } from "../../../../../lib/establishments";
import { getPublicProfile } from "../../../../../lib/public-profile";
import { findBookingService } from "../../../../../lib/services";
import { isValidWhatsApp, whatsappDigits } from "../../../../../lib/whatsapp";

const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validServiceId = (id) => /^[1-9]\d{0,14}$/.test(id ?? "");

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const serviceId = searchParams.get("servico");
    const day = searchParams.get("dia") ?? "";
    const establishment = await findEstablishmentBySlug(slug);
    const service = establishment && validServiceId(serviceId) ? await findBookingService(establishment.id, Number(serviceId)) : null;
    if (!service) return reply({ message: "Serviço não encontrado." }, 404);
    const options = bookingTimes(day, service.duration_minutes);
    if (!options.length) return reply({ times: [] });
    const occupied = await appointmentsForDay(establishment.id, day);
    return reply({ times: options.filter((time) => {
      const start = minuteOfDay(time);
      return occupied.every(({ start_minute, end_minute }) => start + service.duration_minutes <= start_minute || start >= end_minute);
    }) });
  } catch {
    return reply({ message: "Não foi possível consultar os horários. Tente novamente." }, 503);
  }
}

export async function POST(request, { params }) {
  try {
    const { slug } = await params;
    const data = await request.json().catch(() => null);
    const name = typeof data?.name === "string" ? data.name.trim() : "";
    const phone = whatsappDigits(data?.phone);
    const day = typeof data?.day === "string" ? data.day : "";
    const hour = typeof data?.hour === "string" ? data.hour : "";
    const key = typeof data?.key === "string" ? data.key : "";
    if (!name || name.length > 100 || !isValidWhatsApp(phone) || !/^[a-f0-9-]{36}$/i.test(key) || !validServiceId(data?.serviceId)) {
      return reply({ message: "Confira o serviço, o nome e o WhatsApp com DDD." }, 400);
    }
    const establishment = await findEstablishmentBySlug(slug);
    const service = establishment ? await findBookingService(establishment.id, Number(data.serviceId)) : null;
    if (!service) return reply({ message: "Serviço não encontrado." }, 404);
    if (!bookingTimes(day, service.duration_minutes).includes(hour)) {
      return reply({ message: "Esse horário não está disponível. Escolha outro." }, 409);
    }
    const start = minuteOfDay(hour);
    const profile = await getPublicProfile(establishment.id);
    const appointment = await reserveAppointment(establishment.id, service, { day, start, end: start + service.duration_minutes, name, phone, key });
    if (!appointment) return reply({ message: "Esse horário acabou de ser ocupado. Escolha outro." }, 409);

    const displayDay = day.split("-").reverse().join("/");
    const contact = profile?.contact || "";
    let accepted = Boolean(appointment.whatsapp_accepted);
    if (appointment.created && !accepted) {
      accepted = await notifyBooking(contact, { day: displayDay, hour, service: service.name });
      if (accepted) await markWhatsAppAccepted(establishment.id, appointment.id).catch(() => {});
    }
    const text = `Olá! Agendei ${service.name} em ${establishment.name}, dia ${displayDay} às ${hour}. Código: ${appointment.id}.`;
    const whatsappUrl = !accepted && contact ? "https://wa.me/55" + contact + "?" + new URLSearchParams({ text }) : null;
    return reply({ id: appointment.id, whatsappUrl, accepted }, appointment.created ? 201 : 200);
  } catch (error) {
    console.error("Falha ao registrar agendamento:", error.code ?? error.name);
    return reply({ message: "Não foi possível registrar o agendamento. Tente novamente." }, 503);
  }
}
