# Lembretes do Chat Agenda no n8n

O fluxo `chatagenda-lembretes.json` envia ao cliente lembretes antes do atendimento em duas janelas, 24 horas e 3 horas. A agenda usa `America/Sao_Paulo`.

1. Configure `REMINDERS_WEBHOOK_SECRET` na Vercel com um segredo exclusivo de pelo menos 32 caracteres. Faça o deploy do projeto.
2. Importe o fluxo no n8n. Em **Buscar lembretes** e **Registrar resultado**, selecione a mesma credencial Header Auth com o cabeçalho `X-ChatAgenda-Reminders` e o valor configurado na Vercel.
3. Em **Enviar pela Evolution**, selecione a credencial de envio da instância configurada. Mantenha desativado o armazenamento dos dados de execução desse fluxo.
4. Antes de publicar, envie `{"action":"health"}` por POST à rota autenticada `/api/interno/lembretes` e confirme que ela responde `{"enabled":true}`. A checagem não carrega reservas e não envia mensagens.

O fluxo verifica a agenda a cada minuto. O Turso bloqueia o processamento concorrente de um mesmo aviso. Apenas uma recusa explícita por limite do provedor (HTTP 429) admite retentativa. Um envio sem confirmação fica marcado como `uncertain` para evitar duplicatas.
