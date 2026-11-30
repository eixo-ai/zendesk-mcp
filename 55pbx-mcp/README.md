# 55pbx-mcp

Servidor MCP para a plataforma de telefonia **55PBX**, para usar com o Claude (Claude Code, Claude Desktop ou conector customizado no claude.ai).

Baseado na documentação oficial:
- API: https://api-55pbx.readme.io/reference/getting-started-with-your-api
- Webhook Realtime/EndPoint: https://files.55pbx.com/manuais/integration_endpoint.pdf

## Ferramentas

| Ferramenta | Tipo | API 55PBX | Credenciais |
|---|---|---|---|
| `get_report` | leitura | Report (report_01, 02, 03, 04, 06) | `PBX55_API_KEY` |
| `describe_report_fields` | leitura (local) | dicionário de campos da doc | — |
| `get_whatsapp_data` | leitura | Report › WhatsApp | `PBX55_API_KEY` |
| `get_queue_agents` | leitura | Discadora › agentes disponíveis em fila | `PBX55_CLIENT_CODE`, `PBX55_CLIENT_API_KEY` |
| `get_dialer_list_contacts` | leitura | Discadora › contatos da lista / histórico | idem |
| `get_undialed_contacts` | leitura | Discadora › contatos não discados | idem |
| `dialer_insert_contacts` | **escrita** | Discadora › inserção (com agendamento opcional) | idem |
| `dialer_remove_contacts` | **destrutiva** | Discadora › remoção | idem |
| `dial_number` | **escrita** | Discagem automática para ramal (webphone) | idem + `PBX55_DIAL_BEARER_TOKEN` |
| `send_sms` | **escrita / externa** | SMS | `PBX55_API_KEY` |
| `send_whatsapp_message` | **escrita / externa** | Messaging (WhatsApp/Chat) | `PBX55_CENTRAL_ID`, `PBX55_API_KEY`, `PBX55_INTEGRATION_ID`, `PBX55_CLIENT_ID`, remetente |
| `list_realtime_call_events` | leitura | ligações recebidas pelo webhook (só no modo remoto) | `PBX55_WEBHOOK_TOKEN` |

Cada ferramenta só exige as credenciais da API que usa. Se uma credencial estiver faltando, a ferramenta retorna um erro dizendo qual variável definir; as demais continuam funcionando.

As ferramentas de escrita estão marcadas com anotações MCP (`readOnlyHint: false`, e `destructiveHint` na remoção) e as descrições pedem confirmação do usuário antes de executar.

**Ficaram de fora de propósito:**
- **URA Segura** (dados de cartão, ambiente PCI): não deve passar por um modelo de linguagem.
- **URA Dinâmica**: é uma especificação da API que *nós* expomos para a 55PBX, não uma API para consultar.
- **Criar/atualizar ticket Zendesk via 55PBX**: já coberto pelo MCP do Zendesk.

Datas do `get_report` aceitam `AAAA-MM-DD`, `AAAA-MM-DD HH:mm` ou `DD/MM/AAAA HH:mm` (fuso padrão -3). O servidor converte para o formato que a 55PBX espera (`Mon Oct 5 2020 00:00:00 GMT -0300`). Relatórios grandes são paginados (`max_rows`/`offset`), e `fields` permite trazer só algumas colunas.

> **LGPD:** relatórios, listas e eventos trazem telefones, CPF/CNPJ digitados na URA, nomes de operadores e links de gravação. As descrições das ferramentas pedem que o modelo use só o necessário e não replique esses dados em materiais compartilháveis.

## 1. Obter as credenciais

1. **Chave de API e Central ID**: no painel admin da 55PBX (http://admin.55pbx.com/), em *Configurações › Integrações › Webservice (API)*, gere uma chave ([passo a passo](https://suporte.55pbx.com/hc/pt-br/articles/360033884153-Como-habilitar-tokens-da-API-55PBX)). O Central ID (4 dígitos) aparece no canto superior esquerdo do painel.
2. **client_code, api_key, Bearer JWT da discagem e client_id**: solicite ao [Suporte 55PBX](https://suporte.55pbx.com/hc/pt-br).
3. **Integration ID do WhatsApp**: em *Integrações*, clique em *Editar* na integração do WhatsApp e copie o Integration ID.

Veja todas as variáveis em [.env.example](.env.example).

## 2. Uso local (Claude Code / Desktop, via stdio)

```bash
cd 55pbx-mcp && npm install
```

Em um `.mcp.json` (não versionado, já está no `.gitignore`):

```json
{
  "mcpServers": {
    "55pbx": {
      "command": "node",
      "args": ["55pbx-mcp/index.js"],
      "env": {
        "PBX55_API_KEY": "${PBX55_API_KEY}",
        "PBX55_CENTRAL_ID": "${PBX55_CENTRAL_ID}",
        "PBX55_CLIENT_CODE": "${PBX55_CLIENT_CODE}",
        "PBX55_CLIENT_API_KEY": "${PBX55_CLIENT_API_KEY}"
      }
    }
  }
}
```

Os valores `${...}` são lidos das variáveis de ambiente da sua máquina, assim nenhum segredo fica gravado em arquivo.

## 3. Uso remoto (conector customizado no claude.ai + webhook Realtime)

```bash
npm run start:http
```

- `POST /mcp`: endpoint MCP (Streamable HTTP, stateless). Exige `Authorization: Bearer $MCP_AUTH_TOKEN` (ou `?token=`).
- `POST|PUT /webhook/55pbx`: receptor do push Realtime/EndPoint. No painel admin (*Configurações › Integrações*), cadastre a URL `https://SEU-HOST/webhook/55pbx`, o método POST e, como chave, o mesmo valor de `PBX55_WEBHOOK_TOKEN`. A 55PBX envia essa chave no header `token`.
- `GET /healthz`: verificação de saúde.

O webhook guarda em memória as últimas `PBX55_WEBHOOK_MAX_CALLS` ligações, consolidando por `call_id` os pushes de início, fim e transferência. Esses dados se perdem quando o servidor reinicia. Para histórico, use `get_report` com `report_02`.

## Testes

```bash
npm test
```

Os testes simulam o `fetch` e conferem a URL, o método, os headers e o corpo de cada ferramenta contra a documentação. Eles não chamam a 55PBX real.

## Pontos a validar com credenciais reais

A documentação da 55PBX tem algumas inconsistências. Por isso, valide os pontos abaixo no primeiro uso:

- **Report**: o caminho segue o exemplo oficial de 9 segmentos (`…/report/quiz_id/interval/timezone`). A especificação OpenAPI da mesma página omite `interval`.
- **Discagem**: a doc cita `/api/webphone/dial` na introdução e `/api/pbx/webphone/dial` na especificação. Usamos o segundo.
- **Messaging**: o token é gerado com Basic auth (`Central ID` : chave de API). Assumimos que é a mesma chave do painel usada no Report. Se não for, ajuste em `src/client.js`.
