import { cookies } from "next/headers";
import { getCurrentEstablishment } from "../../../lib/current-establishment";
import { updateEstablishment } from "../../../lib/establishments";
import { replaceProductionSession } from "../../../lib/production-auth";
import { slugFromName } from "../../../lib/slug";
import { refreshSession, revokePhoneTokens } from "../../../lib/test-login";
import { isValidWhatsApp, whatsappDigits } from "../../../lib/whatsapp";

const reply = (message, status = 400) => Response.json({ message }, { status });
const trimmed = (value) => typeof value === "string" ? value.trim() : "";

export async function POST(request) {
  try {
    const { phone, establishment } = await getCurrentEstablishment();
    if (!establishment) return reply("Entre na sua conta para editar o estabelecimento.", 401);
    const data = await request.json().catch(() => null);
    const name = trimmed(data?.name);
    const owner = trimmed(data?.owner);
    const slug = slugFromName(trimmed(data?.slug));
    let digits = whatsappDigits(data?.whatsapp);
    if (digits.length > 11 && digits.startsWith("55")) digits = digits.slice(2);
    if (!name || name.length > 100 || !owner || owner.length > 100 || !slug || slug.length > 100 || !isValidWhatsApp(digits)) {
      return reply("Confira o nome, o proprietário, o slug e o WhatsApp com DDD.");
    }

    const updated = await updateEstablishment(establishment, { name, owner, slug, whatsapp: "+55" + digits });
    if (!updated) return reply("O slug ou o WhatsApp já está em uso, ou os dados foram alterados. Confira e tente novamente.", 409);

    if (digits !== phone) {
      const jar = await cookies();
      if (process.env.NODE_ENV === "development") {
        revokePhoneTokens(phone);
        refreshSession(jar, digits);
      } else {
        await replaceProductionSession(jar, establishment.id, "+55" + digits, true);
      }
    }
    return Response.json({ message: "Dados do estabelecimento atualizados.", slug });
  } catch (error) {
    console.error("Falha ao atualizar estabelecimento:", error.code ?? error.name);
    return reply("Não foi possível atualizar os dados agora. Tente novamente.", 503);
  }
}
