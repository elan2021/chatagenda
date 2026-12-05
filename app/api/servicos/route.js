import { getCurrentEstablishment } from "../../../lib/current-establishment";
import { createService } from "../../../lib/services";
import { detectPhotoType, maxPhotoBytes } from "../../../lib/photo-upload";

function invalid(message, status = 400) {
  return Response.json({ message }, { status });
}

export async function POST(request) {
  try {
    const { establishment } = await getCurrentEstablishment();
    if (!establishment) return invalid("Entre na sua conta para cadastrar um serviço.", 401);

    if (Number(request.headers.get("content-length")) > maxPhotoBytes + 64 * 1024) {
      return invalid("Escolha uma foto de até 2 MB.", 413);
    }
    const fields = await request.formData().catch(() => null);
    if (!fields) return invalid("Não foi possível ler os dados do formulário.");

    const name = String(fields.get("name") ?? "").trim();
    const description = String(fields.get("description") ?? "").trim();
    const durationText = String(fields.get("duration") ?? "").trim();
    const priceText = String(fields.get("price") ?? "").trim();
    const duration = Number(durationText);
    if (!name || name.length > 100 || !description || description.length > 1000) {
      return invalid("Informe o nome e a descrição do serviço.");
    }
    if (!/^\d{1,4}$/.test(durationText) || duration < 1 || duration > 1440) {
      return invalid("Informe uma duração entre 1 e 1440 minutos.");
    }

    const price = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(priceText);
    if (!price) return invalid("Informe um preço em reais, como 75,00.");
    const priceCents = Number(price[1]) * 100 + Number((price[2] ?? "").padEnd(2, "0"));
    const file = fields.get("photo");
    if (!(file instanceof File) || !file.size || file.size > maxPhotoBytes) {
      return invalid("Escolha uma foto de até 2 MB.");
    }
    const photo = Buffer.from(await file.arrayBuffer());
    const photoType = detectPhotoType(photo);
    if (!photoType) return invalid("Escolha uma foto no formato JPG, PNG ou WebP.");

    await createService(establishment, { name, description, duration, priceCents, photo, photoType });
    return Response.json({ message: "Serviço cadastrado com sucesso!" }, { status: 201 });
  } catch (error) {
    console.error("Falha ao cadastrar serviço:", error.code ?? error.name);
    return invalid("Não foi possível salvar o serviço agora. Tente novamente.", 503);
  }
}
