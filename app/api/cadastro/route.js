import { getEstablishmentsDatabase } from "../../../lib/establishments";
import { slugFromName } from "../../../lib/slug";
import { isValidWhatsApp, whatsappDigits } from "../../../lib/whatsapp";

export async function POST(request) {
  const data = await request.json().catch(() => null);
  const name = typeof data?.name === "string" ? data.name.trim() : "";
  const owner = typeof data?.owner === "string" ? data.owner.trim() : "";
  const phone = whatsappDigits(data?.whatsapp);
  const slug = slugFromName(name);

  if (!slug || name.length > 100 || !owner || owner.length > 100 || !isValidWhatsApp(phone)) {
    return Response.json({ message: "Confira os nomes e informe um WhatsApp com DDD e 10 ou 11 dígitos." }, { status: 400 });
  }

  try {
    const database = await getEstablishmentsDatabase();
    const result = await database.execute({
      sql: `INSERT INTO establishments (name, slug, owner_name, whatsapp)
            VALUES (?, ?, ?, ?) ON CONFLICT (slug) DO NOTHING RETURNING slug`,
      args: [name, slug, owner, "+55" + phone],
    });

    if (!result.rows.length) {
      return Response.json({ message: "Esse slug já está em uso. Ajuste o nome do estabelecimento e tente novamente." }, { status: 409 });
    }

    return Response.json({ message: "Estabelecimento cadastrado com sucesso!", slug }, { status: 201 });
  } catch (error) {
    console.error("Falha ao salvar estabelecimento:", error.code ?? error.name);
    return Response.json({ message: "Não foi possível salvar o cadastro agora. Tente novamente." }, { status: 503 });
  }
}
