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
4. Para habilitar o login, configure `AUTH_SECRET` com um valor aleatório de pelo menos 32 bytes. Para n8n + Evolution, configure também `OTP_WEBHOOK_URL` (URL de produção HTTPS do webhook) e `OTP_WEBHOOK_SECRET`, igual ao valor da credencial Header Auth `X-ChatAgenda-OTP`. O fluxo recebe `number` e `code` por POST. Desabilite o armazenamento das execuções desse fluxo, pois o corpo contém o código.
5. Como alternativa ao n8n, deixe as duas variáveis `OTP_WEBHOOK_*` vazias e configure `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_API_VERSION` e `WHATSAPP_LOGIN_TEMPLATE`. O modelo deve ser aprovado pela Meta como Authentication em `pt_BR`, com botão **Copy Code** e validade de cinco minutos.
6. Se quiser avisos automáticos de reserva para o estabelecimento, configure o provedor Meta com `WHATSAPP_BOOKING_TEMPLATE` e o WhatsApp público em **Configurações → Página pública**. Veja em `.env.example` o formato do modelo de aviso.
7. Publique como aplicação Next.js, com funções de servidor. Faça um teste de login e agendamento com um estabelecimento de teste após configurar as variáveis.

O login de produção usa códigos únicos e sessões persistidas no Turso. Sem um provedor de envio configurado, a página pública continua disponível e o login informa que está em configuração.

Para usar o serviço compartilhado do Railway, configure `OTP_RAILWAY_URL` com a URL HTTPS completa de `/v1/chatagenda/otp/send` e `OTP_RAILWAY_TOKEN` com o valor da variável `OTP_CHATAGENDA_API_TOKEN` do serviço. Configure as duas variáveis juntas. O Railway tem prioridade quando configurado. Remova ambas para voltar ao webhook do n8n.

## Lembretes de agendamento

O cliente recebe um lembrete aproximadamente 24 h e outro 3 h antes, pelo WhatsApp informado na reserva. O horário é calculado em `America/Sao_Paulo`. Reservas feitas após a janela de um lembrete não recebem aquele aviso retroativamente.

1. Configure `REMINDERS_WEBHOOK_SECRET` no servidor da Vercel com um segredo novo e exclusivo de pelo menos 32 caracteres. Faça um deploy que inclua a rota `/api/interno/lembretes`.
2. Importe `integrations/n8n/chatagenda-lembretes.json` no n8n. Em **Buscar lembretes** e **Registrar resultado**, selecione a mesma credencial **Header Auth**, com nome de cabeçalho `X-ChatAgenda-Reminders` e valor igual ao segredo na Vercel.
3. No nó **Enviar pela Evolution**, selecione uma credencial Evolution autorizada para a instância configurada. Confirme a URL do Chat Agenda nos dois nós que chamam o servidor. Publique o fluxo somente depois de testar com um número autorizado.

O n8n verifica a cada minuto e recupera até 20 minutos de atraso. O Turso impede que duas execuções disputem o mesmo aviso. Limites do provedor (HTTP 429) permitem até três tentativas dentro da janela. Se a resposta do WhatsApp for inconclusiva, o aviso fica como `uncertain` para evitar um reenvio que possa duplicar a mensagem. Os dados das execuções ficam desabilitados no fluxo n8n.

[Next.js na Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) · [WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview)

## API de cadastro de manicures

`POST /api/manicures` cria a conta e a página pública do estabelecimento. Configure `MANICURIST_API_TOKEN` no servidor com um segredo aleatório de pelo menos 32 caracteres e use-o no cabeçalho `Authorization: Bearer <token>`. A chave deve ficar somente no servidor da integração.

Envie `Content-Type: application/json` com o nome do estabelecimento, o nome da profissional e o WhatsApp brasileiro.

```json
{
  "name": "Studio Bella",
  "owner": "Carla Adriana",
  "whatsapp": "+5511999991234"
}
```

A resposta `201` contém `account` com o identificador, o slug, o WhatsApp normalizado e os caminhos `publicPath` e `loginPath`. Um WhatsApp ou slug já em uso retorna `409`. A profissional pode entrar com o OTP pelo WhatsApp cadastrado.

Para publicar um tema já no cadastro, envie os mesmos campos como `multipart/form-data` e anexe o HTML no campo `template`. O arquivo pode ter até 4 MB e deve incluir as marcações `{{agendar_agora}}`, `{{meus_agendamentos}}` e `{{localizacao}}`.

```bash
curl http://localhost:3000/api/manicures \
  -H "Authorization: Bearer ${MANICURIST_API_TOKEN}" \
  -F "name=Studio Bella" \
  -F "owner=Carla Adriana" \
  -F "whatsapp=+5511999991234" \
  -F "template=@tema.html;type=text/html"
```

`account.templatePublished` confirma se a conta já saiu com tema publicado. Um tema inválido retorna `422`, e um arquivo acima do limite retorna `413`. A conta e o tema são gravados juntos.
