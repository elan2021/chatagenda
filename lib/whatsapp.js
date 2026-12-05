export function whatsappDigits(value) {
  return typeof value === "string" ? value.replace(/\D/g, "") : "";
}

export function isValidWhatsApp(digits) {
  return /^[1-9][0-9]{9,10}$/.test(digits);
}

export function formatWhatsApp(value) {
  const digits = whatsappDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits;
  const local = digits.slice(2);
  const split = local.length > 8 ? 5 : 4;
  const suffix = local.length > split ? "-" + local.slice(split) : "";
  return "(" + digits.slice(0, 2) + ") " + local.slice(0, split) + suffix;
}
