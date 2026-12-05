# Chat Agenda

Aplicação Next.js para cadastro de estabelecimentos, gerenciamento de serviços e agendamentos e página pública por slug.

## Desenvolvimento local

Use Node.js 24 e pnpm 10. Crie um arquivo `.env.local` a partir de `.env.example` e configure o Turso. Use um banco separado para testes.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Abra `http://localhost:3000`. Em desenvolvimento, o login mostra o código de teste após informar um WhatsApp cadastrado. A página pública fica em `/e/<slug>`.

## Vercel

1. Importe o repositório `elan2021/chatagenda` na Vercel, selecione o preset **Next.js** e mantenha a raiz do repositório como diretório do projeto.
2. Use Node.js 24 e pnpm 10. Mantenha a instalação e o build automáticos do preset, com o `pnpm-lock.yaml` versionado.
3. Em **Settings → Environment Variables**, configure `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN`. Use credenciais e bancos separados para Production e Preview.
4. Para habilitar o login, configure `AUTH_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_API_VERSION` e `WHATSAPP_LOGIN_TEMPLATE`. Gere um segredo com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. O modelo precisa estar aprovado pela Meta como Authentication em `pt_BR`, com botão **Copy Code** e validade de cinco minutos.
5. Se quiser avisos automáticos de reserva para o estabelecimento, configure também `WHATSAPP_BOOKING_TEMPLATE` e o WhatsApp público em **Configurações → Página pública**. Veja em `.env.example` o formato do modelo de aviso.
6. Publique como aplicação Next.js, com funções de servidor. Faça um teste de login e agendamento com um estabelecimento de teste após configurar as variáveis.

O login de produção usa códigos únicos e sessões persistidas no Turso. Sem a configuração da Meta, a página pública continua disponível e o login informa que está em configuração.

[Next.js na Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) · [WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview)
