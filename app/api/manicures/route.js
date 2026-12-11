import { createHash, timingSafeEqual } from "node:crypto";
import { registerEstablishment } from "../../../lib/establishments";
import { InvalidPublicTemplate, validatePublicTemplate } from "../../../lib/public-template";
import { maxTemplateBytes, templateSizeMessage } from "../../../lib/public-template-limits";
import { registerEstablishmentWithTemplate } from "../../../lib/public-template-storage";

const digest = (value) => createHash("sha256").update(value).digest();
const reply = (body, status, headers = {}) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store", ...headers },
});

export async function POST(request) {
  const token = process.env.MANICURIST_API_TOKEN;
  if (!token || token.length < 32) return reply({ message: "API de cadastro indisponível." }, 503);

  const authorization = request.headers.get("authorization") ?? "";
  const supplied = authorization.match(/^Bearer +([^\s]+)$/i)?.[1] ?? "";
  if (!timingSafeEqual(digest(token), digest(supplied))) {
    return reply({ message: "Não autorizado." }, 401, { "WWW-Authenticate": 'Bearer realm="Chat Agenda"' });
  }

  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json" && type !== "multipart/form-data") {
    return reply({ message: "Envie o cadastro em JSON ou use multipart/form-data para anexar um tema." }, 415);
  }

  try {
    let data;
    let template;
    if (type === "application/json") {
      data = await request.json().catch(() => null);
    } else {
      if (Number(request.headers.get("content-length")) > maxTemplateBytes + 64 * 1024) {
        return reply({ message: templateSizeMessage }, 413);
      }
      const form = await request.formData().catch(() => null);
      if (!form) return reply({ message: "Não foi possível ler os campos do cadastro." }, 400);
      data = { name: form.get("name"), owner: form.get("owner"), whatsapp: form.get("whatsapp") };
      const file = form.get("template");
      if (file !== null) {
        if (!(file instanceof File) || !file.size || !/\.html?$/i.test(file.name)) {
          return reply({ message: "Envie um arquivo .html ou .htm no campo template." }, 400);
        }
        if (file.size > maxTemplateBytes) return reply({ message: templateSizeMessage }, 413);
        const bytes = await file.arrayBuffer();
        try {
          template = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          return reply({ message: "Salve o arquivo HTML com codificação UTF-8." }, 400);
        }
        validatePublicTemplate(template);
      }
    }

    const { status, message, establishment } = await (template
      ? registerEstablishmentWithTemplate(data, template)
      : registerEstablishment(data));
    if (status !== 201) return reply({ message }, status);

    const publicPath = "/e/" + encodeURIComponent(establishment.slug);
    return reply({
      message: "Conta cadastrada com sucesso.",
      account: {
        id: Number(establishment.id),
        name: establishment.name,
        owner: establishment.owner_name,
        whatsapp: establishment.whatsapp,
        slug: establishment.slug,
        publicPath,
        loginPath: "/login",
        templatePublished: Boolean(template),
      },
    }, 201, { Location: publicPath });
  } catch (error) {
    if (error instanceof InvalidPublicTemplate) return reply({ message: error.message }, 422);
    console.error("Falha ao cadastrar manicure:", error.code ?? error.name);
    return reply({ message: "Não foi possível salvar o cadastro agora. Tente novamente." }, 503);
  }
}
