import { registerEstablishment } from "../../../lib/establishments";

export async function POST(request) {
  const data = await request.json().catch(() => null);
  try {
    const { status, message, establishment } = await registerEstablishment(data);
    if (status !== 201) return Response.json({ message }, { status });
    return Response.json({ message: "Estabelecimento cadastrado com sucesso!", slug: establishment.slug }, { status });
  } catch (error) {
    console.error("Falha ao salvar estabelecimento:", error.code ?? error.name);
    return Response.json({ message: "Não foi possível salvar o cadastro agora. Tente novamente." }, { status: 503 });
  }
}
