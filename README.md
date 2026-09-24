# zendesk-mcp

Servidor MCP customizado para o Zendesk Support, para usar com o Claude Code.

## Ferramentas disponíveis

- `search_tickets` — busca tickets usando a sintaxe de busca do Zendesk
- `list_recent_tickets` — lista os tickets mais recentemente atualizados
- `get_ticket` — detalhes de um ticket
- `get_ticket_comments` — thread de comentários de um ticket
- `create_ticket` — cria um novo ticket
- `update_ticket` — atualiza status/prioridade/assignee/tags
- `add_comment` — adiciona comentário público ou nota interna a um ticket
- `search_users` — busca usuários
- `get_user` — detalhes de um usuário
- `list_organizations` / `get_organization`
- `list_macros`
- `list_views`

## 1. Gerar o API Token no Zendesk

1. Entre no Zendesk como administrador.
2. Vá em **Admin Center** → **Apps and integrations** → **APIs** → **Zendesk API**.
3. Ative **Token access**.
4. Clique em **Add API token**, copie o token (ele só é exibido uma vez).

Você também vai precisar de:
- **Subdomínio**: se você acessa `https://suaempresa.zendesk.com`, o subdomínio é `suaempresa`.
- **E-mail**: o e-mail do agente/admin dono do token.

## 2. Configurar credenciais

Edite o arquivo [.mcp.json](.mcp.json) neste projeto e substitua:

```json
"ZENDESK_SUBDOMAIN": "suaempresa",
"ZENDESK_EMAIL": "voce@suaempresa.com",
"ZENDESK_API_TOKEN": "cole_o_token_aqui"
```

> O token fica salvo em texto simples nesse arquivo local. Não faça commit dele em repositórios compartilhados — se este projeto for versionado com git, adicione `.mcp.json` ao `.gitignore` ou mova as credenciais para variáveis de ambiente do sistema.

## 3. Ativar no Claude Code

Este projeto já tem um `.mcp.json` na raiz. Ao abrir esta pasta no Claude Code (ou reiniciar a sessão nela), o Claude vai detectar o servidor `zendesk` e pedir aprovação para usá-lo — aprove quando solicitado.

Se preferir aprovar por linha de comando:

```bash
claude mcp list
```

## 4. Testar

Peça para o Claude, por exemplo: "liste os 5 tickets mais recentes do Zendesk" ou "busque tickets abertos com prioridade urgente".

## Rodar manualmente (debug)

```bash
$env:ZENDESK_SUBDOMAIN="suaempresa"; $env:ZENDESK_EMAIL="voce@suaempresa.com"; $env:ZENDESK_API_TOKEN="token"; node index.js
```

O servidor fala MCP via stdio — não espere output no terminal, ele fica esperando um cliente MCP se conectar.
