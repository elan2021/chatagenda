import { getCurrentEstablishment } from "../../../lib/current-establishment";
import { geocodeAddress } from "../../../lib/geocode-address";
import { detectPhotoType, maxPhotoBytes } from "../../../lib/photo-upload";
import { getPublicProfile, savePublicProfile } from "../../../lib/public-profile";
import { isValidWhatsApp, whatsappDigits } from "../../../lib/whatsapp";

const reply = (message, status = 400) => Response.json({ message }, { status });

export async function POST(request) {
  try {
    const { establishment } = await getCurrentEstablishment();
    if (!establishment) return reply("Entre na sua conta para editar a página pública.", 401);
    if (Number(request.headers.get("content-length")) > 2 * maxPhotoBytes + 64 * 1024) {
      return reply("Cada imagem pode ter até 2 MB.", 413);
    }
    const data = await request.formData().catch(() => null);
    if (!data) return reply("Formulário inválido.");
    const address = String(data.get("address") ?? "").trim();
    const contact = whatsappDigits(data.get("contact"));
    if (address.length > 300 || (contact && !isValidWhatsApp(contact))) {
      return reply("Confira o endereço e o WhatsApp público com DDD.");
    }
    const file = data.get("photo");
    let photo = null;
    let photoType = null;
    if (file instanceof File && file.size) {
      if (file.size > maxPhotoBytes) return reply("Escolha uma imagem de até 2 MB.", 413);
      photo = Buffer.from(await file.arrayBuffer());
      photoType = detectPhotoType(photo);
      if (!photoType) return reply("Use uma imagem JPG, PNG ou WebP.");
    }
    const coverFile = data.get("cover");
    let cover = null;
    let coverType = null;
    if (coverFile instanceof File && coverFile.size) {
      if (coverFile.size > maxPhotoBytes) return reply("Escolha uma capa de até 2 MB.", 413);
      cover = Buffer.from(await coverFile.arrayBuffer());
      coverType = detectPhotoType(cover);
      if (!coverType) return reply("Use uma capa JPG, PNG ou WebP.");
    }
    let coordinates = { latitude: null, longitude: null };
    if (address) {
      const current = await getPublicProfile(establishment.id);
      if (current?.address === address && Number.isFinite(current.latitude) && Number.isFinite(current.longitude)) {
        coordinates = { latitude: current.latitude, longitude: current.longitude };
      } else {
        try {
          coordinates = await geocodeAddress(address);
        } catch {
          return reply("A busca de endereço está indisponível. Tente salvar novamente em instantes.", 503);
        }
        if (!coordinates) return reply("Não encontramos esse endereço. Confira rua, número, cidade, estado e CEP.", 422);
      }
    }
    await savePublicProfile(establishment.id, { address, contact, ...coordinates, photo, photoType, cover, coverType });
    if (cover) return reply("Capa atualizada na página pública.", 200);
    return reply(address ? "Página pública atualizada. Endereço localizado no mapa." : "Página pública atualizada.", 200);
  } catch (error) {
    console.error("Falha ao salvar perfil público:", error.code ?? error.name);
    return reply("Não foi possível salvar a página pública agora.", 503);
  }
}
