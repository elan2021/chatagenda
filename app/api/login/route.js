import { cookies } from "next/headers";
import { findEstablishmentByPhone } from "../../../lib/establishments";
import { endSession } from "../../../lib/current-establishment";
import { beginProductionLogin, finishProductionLogin, productionLoginConfigured } from "../../../lib/production-auth";
import {
  CHALLENGE_COOKIE, CHALLENGE_TTL,
  TEST_CODE, issueToken, readToken, refreshSession, revokeToken,
} from "../../../lib/test-login";
import { isValidWhatsApp, whatsappDigits } from "../../../lib/whatsapp";

const cookieOptions = { httpOnly: true, sameSite: "strict", path: "/" };

export async function POST(request) {
  const data = await request.json().catch(() => null);
  if (process.env.NODE_ENV !== "development") {
    return productionLogin(data);
  }

  const jar = await cookies();
  const challenge = jar.get(CHALLENGE_COOKIE)?.value;

  if (data?.step === "request") {
    const digits = whatsappDigits(data.whatsapp);
    if (!isValidWhatsApp(digits)) {
      return Response.json({ message: "Informe um WhatsApp com DDD e 10 ou 11 dígitos." }, { status: 400 });
    }

    try {
      if (!await findEstablishmentByPhone(digits)) {
        return Response.json({ message: "Cadastre este WhatsApp antes de entrar." }, { status: 404 });
      }
    } catch (error) {
      console.error("Falha ao consultar cadastro:", error.code ?? error.name);
      return Response.json({ message: "Não foi possível consultar o cadastro. Tente novamente." }, { status: 503 });
    }

    revokeToken(challenge);
    jar.set(CHALLENGE_COOKIE, issueToken("challenge", digits, CHALLENGE_TTL), {
      ...cookieOptions, maxAge: CHALLENGE_TTL,
    });
    return Response.json({ message: "Código de teste disponível." });
  }

  if (data?.step === "verify") {
    const phone = readToken(challenge, "challenge");
    if (!phone) {
      return Response.json({ message: "Solicite um novo código para continuar." }, { status: 410 });
    }
    if (data.code !== TEST_CODE) {
      return Response.json({ message: "Código incorreto. Confira os seis dígitos." }, { status: 400 });
    }

    revokeToken(challenge);
    jar.delete(CHALLENGE_COOKIE);
    refreshSession(jar, phone);
    return Response.json({ message: "Login realizado." });
  }

  return Response.json({ message: "Solicitação inválida." }, { status: 400 });
}

async function productionLogin(data) {
  if (!productionLoginConfigured()) {
    return Response.json({ message: "O login por WhatsApp ainda está em configuração." }, { status: 503 });
  }
  try {
    const jar = await cookies();
    if (data?.step === "request") {
      const digits = whatsappDigits(data.whatsapp);
      if (!isValidWhatsApp(digits)) return Response.json({ message: "Informe o WhatsApp com DDD." }, { status: 400 });
      const establishment = await findEstablishmentByPhone(digits);
      if (establishment) await beginProductionLogin(jar, establishment);
      return Response.json({ message: "Se o número estiver cadastrado, você receberá o código pelo WhatsApp." });
    }
    if (data?.step === "verify") {
      const verified = typeof data.code === "string" && await finishProductionLogin(jar, data.code);
      return verified ? Response.json({ message: "Login realizado." }) :
        Response.json({ message: "Código incorreto ou expirado. Se necessário, solicite outro." }, { status: 400 });
    }
    return Response.json({ message: "Solicitação inválida." }, { status: 400 });
  } catch (error) {
    console.error("Falha no login por WhatsApp:", error.code ?? error.name);
    return Response.json({ message: "O login está temporariamente indisponível. Tente novamente." }, { status: 503 });
  }
}

export async function DELETE() {
  await endSession();
  return new Response(null, { status: 204 });
}
