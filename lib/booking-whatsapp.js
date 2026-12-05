// The approved pt_BR template takes a date, a time, and a service name, in that order.
export async function notifyBooking(contact, { day, hour, service }) {
  const { WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_BOOKING_TEMPLATE, WHATSAPP_API_VERSION } = process.env;
  if (!contact || !WHATSAPP_ACCESS_TOKEN || !WHATSAPP_BOOKING_TEMPLATE ||
      !/^\d+$/.test(WHATSAPP_PHONE_NUMBER_ID ?? "") || !/^v\d+\.\d+$/.test(WHATSAPP_API_VERSION ?? "")) return false;

  try {
    const response = await fetch(`https://graph.facebook.com/${WHATSAPP_API_VERSION}/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: "Bearer " + WHATSAPP_ACCESS_TOKEN, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: "55" + contact,
        type: "template",
        template: {
          name: WHATSAPP_BOOKING_TEMPLATE,
          language: { code: "pt_BR" },
          components: [{
            type: "body",
            parameters: [day, hour, service].map((text) => ({ type: "text", text: text.replace(/\s+/g, " ").trim() })),
          }],
        },
      }),
    });
    if (!response.ok) return false;
    const result = await response.json();
    return Boolean(result.messages?.[0]?.id);
  } catch {
    return false;
  }
}
