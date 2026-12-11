import { getCurrentEstablishment } from "../../../lib/current-establishment";
import { InvalidPublicTemplate, validatePublicTemplate } from "../../../lib/public-template";
import { maxTemplateBytes, templateSizeMessage } from "../../../lib/public-template-limits";
import { publishTemplate, restoreDefaultTemplate, saveTemplateDraft } from "../../../lib/public-template-storage";

const reply = (message, status, template) => Response.json({ message, template }, { status });

async function readTemplate(request) {
  if (!request.body || Number(request.headers.get("content-length")) > maxTemplateBytes) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks, bytes));
      bytes += value.byteLength;
      if (bytes > maxTemplateBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request) {
  if (request.headers.get("x-chatagenda-template") !== "1") return reply("Solicitação inválida.", 403);
  try {
    const { establishment } = await getCurrentEstablishment();
    if (!establishment) return reply("Entre na sua conta para editar o template.", 401);
    const type = request.headers.get("content-type")?.split(";")[0].trim();
    if (type === "text/html") {
      let source;
      try {
        source = await readTemplate(request);
      } catch {
        return reply("Salve o arquivo HTML com codificação UTF-8.", 400);
      }
      if (source === null) return reply(templateSizeMessage, 413);
      validatePublicTemplate(source);
      const template = await saveTemplateDraft(establishment.id, source);
      return reply("Rascunho salvo. Abra a prévia antes de publicar.", 200, template);
    }
    if (type !== "application/json") return reply("Formato de solicitação inválido.", 415);
    const data = await request.json().catch(() => null);
    if (data?.action === "publish" && typeof data.revision === "string" && data.revision.length === 36) {
      const template = await publishTemplate(establishment.id, data.revision);
      if (!template) return reply("O rascunho mudou. Recarregue a página e confira a nova prévia.", 409);
      return reply("Template publicado na sua página pública.", 200, template);
    }
    if (data?.action === "restore") {
      const template = await restoreDefaultTemplate(establishment.id);
      return reply("Visual padrão restaurado. Seu rascunho foi mantido.", 200, template);
    }
    return reply("Solicitação inválida.", 400);
  } catch (error) {
    if (error instanceof InvalidPublicTemplate) return reply(error.message, 422);
    console.error("Falha ao editar template público:", error.code ?? error.name);
    return reply("Não foi possível atualizar o template agora.", 503);
  }
}
