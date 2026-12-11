import { parse } from "parse5";

const requiredSlots = ["agendar_agora", "meus_agendamentos", "localizacao"];
const slots = new Set([
  ...requiredSlots, "nome_estabelecimento", "nome_profissional", "capa", "foto_profissional", "aviso_previa",
]);
const tags = new Set("main header footer article section nav aside div span h1 h2 h3 h4 h5 h6 p address blockquote figure figcaption strong em b i small abbr ul ol li dl dt dd br hr img details summary table caption thead tbody tr th td a".split(" "));
const voidTags = new Set(["br", "hr", "img"]);
const attributes = new Set(["class", "id", "style", "title", "role", "lang", "dir", "hidden", "aria-label", "aria-labelledby", "aria-describedby", "aria-hidden"]);
const imageData = /^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/]+=*$/i;
const marker = /^\s*(\/?)[{][{]\s*(\w+)\s*[}][}]\s*$/;
const textSlot = /[{][{]\s*(\w+)\s*[}][}]/g;

export class InvalidPublicTemplate extends Error {}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function attributeAllowed(tag, name, value) {
  if (attributes.has(name)) return true;
  if (tag === "img") return name === "alt" || (name === "src" && imageData.test(value)) ||
    (["width", "height"].includes(name) && /^\d{1,4}$/.test(value));
  if (tag === "details") return name === "open";
  return false;
}

function compile(source) {
  const document = parse(source, { scriptingEnabled: false });
  const root = document.childNodes.find((node) => node.tagName === "html");
  const head = root.childNodes.find((node) => node.tagName === "head");
  const body = root.childNodes.find((node) => node.tagName === "body");
  if (!body) throw new InvalidPublicTemplate("Inclua o conteúdo do template no corpo do HTML.");
  const css = [];
  const found = new Set();

  function register(name) {
    if (!slots.has(name)) throw new InvalidPublicTemplate("Marcação desconhecida: " + name + ".");
    if (found.has(name)) throw new InvalidPublicTemplate("Use a marcação " + name + " apenas uma vez.");
    found.add(name);
    return { slot: name };
  }

  function collectStyle(node) {
    css.push(node.childNodes.map(({ value }) => value).join("").replaceAll("<", "\\3c "));
  }

  function walk(nodes, depth = 0) {
    if (depth > 64) throw new InvalidPublicTemplate("Reduza a quantidade de elementos HTML aninhados.");
    const parts = [];
    for (let index = 0; index < nodes.length; index += 1) {
      const node = nodes[index];
      if (node.nodeName === "#comment") {
        const match = node.data.match(marker);
        if (!match) continue;
        const [, closing, name] = match;
        if (closing) throw new InvalidPublicTemplate("Fechamento sem abertura para a marcação " + name + ".");
        let end = index + 1;
        while (end < nodes.length) {
          const candidate = nodes[end];
          const close = candidate.nodeName === "#comment" && candidate.data.match(marker);
          if (close?.[1] === "/" && close[2] === name) break;
          end += 1;
        }
        if (end === nodes.length) throw new InvalidPublicTemplate("Feche a marcação " + name + " dentro do mesmo elemento.");
        parts.push(register(name));
        index = end;
      } else if (node.nodeName === "#text") {
        let offset = 0;
        for (const match of node.value.matchAll(textSlot)) {
          parts.push(escapeHtml(node.value.slice(offset, match.index)), register(match[1]));
          offset = match.index + match[0].length;
        }
        parts.push(escapeHtml(node.value.slice(offset)));
      } else if (node.tagName === "style" && node.namespaceURI === "http://www.w3.org/1999/xhtml") {
        collectStyle(node);
      } else if (node.namespaceURI === "http://www.w3.org/1999/xhtml" && tags.has(node.tagName)) {
        const tag = node.tagName;
        const attrs = node.attrs.filter(({ name, value }) => attributeAllowed(tag, name, value))
          .map(({ name, value }) => " " + name + '="' + escapeHtml(value) + '"').join("");
        parts.push("<" + tag + attrs + ">");
        if (!voidTags.has(tag)) {
          for (const part of walk(node.childNodes, depth + 1)) parts.push(part);
          parts.push("</" + tag + ">");
        }
      }
    }
    return parts;
  }

  for (const node of head.childNodes) {
    if (node.tagName === "style") collectStyle(node);
  }
  const parts = walk(body.childNodes);
  const missing = requiredSlots.filter((name) => !found.has(name));
  if (missing.length) throw new InvalidPublicTemplate("Inclua as marcações " + missing.map((name) => "{{" + name + "}}").join(", ") + ".");
  return { parts, css: css.join("\n") };
}

export function validatePublicTemplate(source) {
  compile(source);
}

function button(action, label) {
  return `<button type="button" class="action chatagenda-action" data-chatagenda-action="${action}" aria-haspopup="dialog">${label}</button>`;
}

export function renderPublicTemplate(source, { establishment, profile, hasMap }) {
  const { parts, css } = compile(source);
  const replacements = {
    nome_estabelecimento: escapeHtml(establishment.name),
    nome_profissional: escapeHtml(establishment.owner_name),
    capa: '<img data-chatagenda-image="cover" alt="">',
    foto_profissional: '<img data-chatagenda-image="avatar" alt="Foto ou logo profissional">',
    agendar_agora: button("book", "Agendar agora"),
    meus_agendamentos: button("lookup", "Consultar agendamentos"),
    localizacao: (profile?.address ? "<address>" + escapeHtml(profile.address) + "</address>" :
      "<p>" + (hasMap ? "Confira nossa localização no mapa." : "Endereço ainda não informado.") + "</p>") +
      (hasMap ? button("map", "Ver mapa") : ""),
    aviso_previa: "",
  };
  const html = parts.map((part) => typeof part === "string" ? part : replacements[part.slot]).join("");
  const policy = "default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'";
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="${policy}">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(establishment.name)}</title>
    <style>body{display:flow-root;margin:0}.chatagenda-action{cursor:pointer;min-height:44px} ${css}</style>
    </head><body>${html}</body></html>`;
}
