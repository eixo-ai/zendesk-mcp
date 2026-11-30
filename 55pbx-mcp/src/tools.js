import { z } from "zod";
import {
  config,
  URLS,
  pbxRequest,
  dialerHeaders,
  keyHeader,
  requireConfig,
  getMessagingToken,
  toPbxDate,
  reportUrl,
} from "./client.js";
import { REPORT_FIELDS } from "./report-fields.js";
import { queryEvents } from "./realtime-store.js";

const LGPD_NOTE =
  "O retorno pode conter dados pessoais (telefones, documentos, nomes, URLs de gravação). Use só o necessário e não replique em materiais compartilháveis.";

function toResult(data) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

function toError(err) {
  const msg = err?.name === "TimeoutError" ? "Tempo limite excedido na chamada à 55PBX." : err.message;
  return { content: [{ type: "text", text: `Erro: ${msg}` }], isError: true };
}

const wrap = (fn) => async (args) => {
  try {
    return toResult(await fn(args));
  } catch (err) {
    return toError(err);
  }
};

/** Pagina arrays grandes (ex.: data_report02) para não estourar o contexto do modelo. */
function paginate(data, { offset = 0, max_rows = 100, fields } = {}) {
  const pick = (row) =>
    fields?.length && row && typeof row === "object"
      ? Object.fromEntries(fields.filter((f) => f in row).map((f) => [f, row[f]]))
      : row;
  const slice = (arr) => arr.slice(offset, offset + max_rows).map(pick);
  if (Array.isArray(data)) {
    return { total_rows: data.length, offset, returned: slice(data).length, rows: slice(data) };
  }
  if (data && typeof data === "object") {
    const out = {};
    const pagination = {};
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v) && v.length && typeof v[0] === "object") {
        out[k] = slice(v);
        pagination[k] = { total_rows: v.length, offset, returned: out[k].length };
      } else {
        out[k] = v;
      }
    }
    if (Object.keys(pagination).length) out._paginacao = pagination;
    return out;
  }
  return data;
}

const READ = { readOnlyHint: true, destructiveHint: false, openWorldHint: true };
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: true };
const DESTRUCTIVE = { readOnlyHint: false, destructiveHint: true, openWorldHint: true };

const REPORTS = {
  report_01: "Ligações — visão macro (totais, SLA, TME/TMA, abandonos). Retorna um objeto de métricas.",
  report_02: "Detalhes de ligações — uma linha por ligação (data_report02).",
  report_03: "Operadores — métricas por agente (tempo logado, pausas, atendidas, produtividade).",
  report_04: "Ações de operador — eventos de login/logout/pausa por agente.",
  report_06: "Intervalo detalhado — métricas segregadas por intervalos (exige interval_minutes).",
};

const phoneE164 = z
  .string()
  .regex(/^\+\d{10,15}$/, "Use o padrão E.164: +DDI DDD número, ex.: +5511912345678");

/**
 * Registra as ferramentas no servidor MCP.
 * @param {import("@modelcontextprotocol/sdk/server/mcp.js").McpServer} server
 * @param {{ realtime?: boolean }} opts realtime=true expõe a consulta aos eventos recebidos via webhook.
 */
export function registerTools(server, { realtime = false } = {}) {
  // ------------------------------------------------------------------ REPORT
  server.registerTool(
    "get_report",
    {
      title: "Relatório de ligações 55PBX",
      description:
        "Extrai um relatório da API de Report da 55PBX para um período. Relatórios: " +
        Object.entries(REPORTS)
          .map(([k, v]) => `${k} = ${v}`)
          .join(" | ") +
        ". Datas no horário local do fuso informado (padrão -3, Brasília). Linhas são paginadas por max_rows/offset; " +
        "use 'fields' para trazer só algumas colunas e describe_report_fields para entender os campos. " +
        "Relatórios longos podem demorar. " +
        LGPD_NOTE,
      inputSchema: {
        report: z.enum(Object.keys(REPORTS)).describe("Relatório a extrair"),
        date_start: z.string().describe("Início: AAAA-MM-DD, AAAA-MM-DD HH:mm ou DD/MM/AAAA HH:mm"),
        date_end: z.string().describe("Fim (se só a data, considera 23:59:59)"),
        queue: z.string().optional().default("all_queues").describe("queue_id ou 'all_queues'"),
        number: z
          .string()
          .optional()
          .default("all_numbers")
          .describe("Número de entrada (DDI+DDD+Número, ex.: 551148732198) ou 'all_numbers'"),
        agent: z.string().optional().default("all_agent").describe("agent_id ou 'all_agent'"),
        quiz_id: z.string().optional().default("undefined").describe("ID da pesquisa de satisfação ou 'undefined'"),
        interval_minutes: z.number().int().positive().optional().describe("Somente report_06: intervalo em minutos (ex.: 60)"),
        timezone: z.number().min(-12).max(12).optional().default(-3).describe("Fuso horário, -12 a 12 (padrão -3)"),
        max_rows: z.number().int().min(1).max(1000).optional().default(100),
        offset: z.number().int().min(0).optional().default(0),
        fields: z.array(z.string()).optional().describe("Colunas a manter nas linhas (ex.: ['call_id','call_date','queue_name'])"),
      },
      annotations: READ,
    },
    wrap(async (a) => {
      requireConfig("apiKey");
      if (a.report === "report_06" && !a.interval_minutes) {
        throw new Error("report_06 exige interval_minutes.");
      }
      const url = reportUrl({
        dateStart: toPbxDate(a.date_start, a.timezone, false),
        dateEnd: toPbxDate(a.date_end, a.timezone, true),
        queue: a.queue,
        number: a.number,
        agent: a.agent,
        report: a.report,
        quizId: a.quiz_id,
        interval: a.interval_minutes ? String(a.interval_minutes) : "undefined",
        timezone: a.timezone,
      });
      const data = await pbxRequest(url, { headers: keyHeader(), timeoutMs: config.reportTimeoutMs });
      return {
        fonte: "55PBX API Report",
        relatorio: a.report,
        periodo: { inicio: a.date_start, fim: a.date_end, timezone: a.timezone },
        ...paginate(data, a),
      };
    })
  );

  server.registerTool(
    "describe_report_fields",
    {
      title: "Dicionário de campos dos relatórios",
      description:
        "Retorna o significado de cada campo dos relatórios da 55PBX (report_01 a report_04) e do webhook realtime, conforme a documentação oficial. Não chama a API.",
      inputSchema: {
        report: z.enum(["report_01", "report_02", "report_03", "report_04", "realtime_webhook"]),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    wrap(async ({ report }) => ({ report, fields: REPORT_FIELDS[report] }))
  );

  server.registerTool(
    "get_whatsapp_data",
    {
      title: "Dados de atendimentos WhatsApp",
      description:
        "Lista atendimentos de WhatsApp registrados na 55PBX em um período (operador, ramal, canal, data). " + LGPD_NOTE,
      inputSchema: {
        extraction_started_at: z.string().describe("Início no formato AAAA-MM-DDTHH:mm:ss.000Z"),
        extraction_finished_at: z.string().describe("Fim no formato AAAA-MM-DDTHH:mm:ss.000Z"),
        origin: z.string().optional().describe("Canal de origem da conversa (opcional)"),
        branch_number: z.string().optional().default("all_branch").describe("Ramal (login SIP) ou 'all_branch'"),
        max_rows: z.number().int().min(1).max(1000).optional().default(100),
        offset: z.number().int().min(0).optional().default(0),
      },
      annotations: READ,
    },
    wrap(async (a) => {
      const params = new URLSearchParams({
        extraction_started_at: a.extraction_started_at,
        extraction_finished_at: a.extraction_finished_at,
        branch_number: a.branch_number,
      });
      if (a.origin) params.set("origin", a.origin);
      const data = await pbxRequest(`${URLS.whatsappData}?${params}`, {
        headers: keyHeader(),
        timeoutMs: config.reportTimeoutMs,
      });
      return paginate(data, a);
    })
  );

  // ------------------------------------------------------------------ DISCADORA (leitura)
  server.registerTool(
    "get_queue_agents",
    {
      title: "Agentes da fila em tempo real",
      description:
        "Retorna os agentes de uma fila e seus status em tempo real (livres, logados, chamadas aguardando).",
      inputSchema: { queue_id: z.string().describe("ID da fila") },
      annotations: READ,
    },
    wrap(async ({ queue_id }) =>
      pbxRequest(`${URLS.dialer}/queue/realtime/${encodeURIComponent(queue_id)}`, {
        method: "POST",
        headers: dialerHeaders(),
      })
    )
  );

  server.registerTool(
    "get_dialer_list_contacts",
    {
      title: "Contatos de uma lista da discadora",
      description:
        "Lista os contatos de uma lista da discadora. mode='current' = contatos atualmente na lista; mode='history' = todos já inseridos. " +
        LGPD_NOTE,
      inputSchema: {
        list_id: z.string(),
        mode: z.enum(["current", "history"]).optional().default("current"),
        max_rows: z.number().int().min(1).max(1000).optional().default(200),
        offset: z.number().int().min(0).optional().default(0),
      },
      annotations: READ,
    },
    wrap(async ({ list_id, mode, ...page }) => {
      const path = mode === "history" ? "history" : "now";
      const data = await pbxRequest(`${URLS.dialer}/list/${path}/${encodeURIComponent(list_id)}`, {
        headers: dialerHeaders(),
      });
      return paginate(data, page);
    })
  );

  server.registerTool(
    "get_undialed_contacts",
    {
      title: "Contatos não discados",
      description: "Retorna os contatos de uma campanha da discadora que ainda não tiveram tentativa de ligação. " + LGPD_NOTE,
      inputSchema: {
        campaign_id: z.string(),
        list_ids: z.array(z.number().int()).optional().describe("Restringir a listas específicas"),
        max_rows: z.number().int().min(1).max(1000).optional().default(200),
        offset: z.number().int().min(0).optional().default(0),
      },
      annotations: READ,
    },
    wrap(async ({ campaign_id, list_ids, ...page }) => {
      const data = await pbxRequest(`${URLS.dialer}/campaign/list/status`, {
        method: "POST",
        headers: dialerHeaders(),
        body: { id_campaign: campaign_id, ...(list_ids?.length && { id_lists: list_ids }) },
      });
      return paginate(data, page);
    })
  );

  // ------------------------------------------------------------------ DISCADORA (escrita)
  const contactSchema = z.object({
    contact_id: z.string().describe("ID do contato na lista (ex.: ID do cliente no CRM)"),
    phones: z
      .array(
        z.object({
          country_code: z.string().optional().default("55"),
          area_code: z.string().describe("DDD"),
          phone: z.string().describe("Número sem DDD"),
        })
      )
      .min(1),
    data: z
      .array(z.object({ field_name: z.string(), field_value: z.string() }))
      .optional()
      .describe("Dados exibidos ao operador. field_name sem espaços/acentos (use _)."),
    schedule: z
      .string()
      .optional()
      .describe("Agendamento ISO 8601 com fuso, ex.: 2026-12-01T10:00:00.000Z-0300"),
  });

  server.registerTool(
    "dialer_insert_contacts",
    {
      title: "Inserir contatos na discadora",
      description:
        "AÇÃO DE ESCRITA: insere (ou atualiza) contatos em uma lista de campanha da discadora preditiva — eles passam a ser discados automaticamente. " +
        "Mostre ao usuário a prévia (campanha, lista e contatos) e obtenha confirmação antes de chamar. Para lotes grandes, teste antes com poucos contatos.",
      inputSchema: {
        name: z.string().describe("Nome da requisição/lista"),
        campaign_id: z.string(),
        list_id: z.string().optional().describe("ID de uma lista existente; omita para criar nova"),
        contacts: z.array(contactSchema).min(1).max(5000),
      },
      annotations: WRITE,
    },
    wrap(async ({ name, campaign_id, list_id, contacts }) => {
      const contact_list = contacts.map((c) => {
        const data_list = [...(c.data || [])];
        if (c.schedule) data_list.push({ field_name: "schedule", field_value: c.schedule });
        return {
          contact_id: c.contact_id,
          phone_list: c.phones,
          ...(data_list.length && { data_list }),
        };
      });
      // "campain_id" é a grafia exata exigida pela API da 55PBX.
      return pbxRequest(`${URLS.dialer}/list/create`, {
        method: "POST",
        headers: dialerHeaders(),
        body: { name, campain_id: campaign_id, ...(list_id && { list_id }), contact_list },
      });
    })
  );

  server.registerTool(
    "dialer_remove_contacts",
    {
      title: "Remover contatos da discadora",
      description:
        "AÇÃO DESTRUTIVA: remove contatos (ou só um telefone do contato) de uma lista da discadora. " +
        "Mostre ao usuário o que será removido e obtenha confirmação antes de chamar.",
      inputSchema: {
        name: z.string().describe("Nome da requisição"),
        campaign_id: z.string(),
        list_id: z.string().optional(),
        remove: z
          .array(
            z.object({
              parameter: z.enum(["by_phone", "by_id"]).describe("Localizar contato por telefone ou por ID"),
              value: z.string().describe("Telefone em E.164 (+551148732198) ou contact_id"),
              phone: z
                .string()
                .optional()
                .describe("Se informado, remove só este telefone (E.164) do contato; se omitido, remove o contato"),
            })
          )
          .min(1),
      },
      annotations: DESTRUCTIVE,
    },
    wrap(async ({ name, campaign_id, list_id, remove }) =>
      pbxRequest(`${URLS.dialer}/list/remove`, {
        method: "POST",
        headers: dialerHeaders(),
        body: { name, campain_id: campaign_id, ...(list_id && { list_id }), remove_list: remove },
      })
    )
  );

  // ------------------------------------------------------------------ DISCAGEM / MENSAGENS
  server.registerTool(
    "dial_number",
    {
      title: "Originar ligação pelo webphone",
      description:
        "AÇÃO DE ESCRITA: faz o webphone de um ramal (identificado pelo e-mail do usuário 55PBX) ligar para um número. " +
        "O ramal precisa estar logado no webphone e sem pausa. Confirme com o usuário ramal e número antes de chamar.",
      inputSchema: {
        email: z.string().email().describe("E-mail do ramal/usuário cadastrado na 55PBX"),
        phone: phoneE164,
      },
      annotations: WRITE,
    },
    wrap(async ({ email, phone }) => {
      requireConfig("dialBearerToken");
      return pbxRequest(URLS.webphoneDial, {
        method: "POST",
        headers: { ...dialerHeaders(), Authorization: `Bearer ${config.dialBearerToken}` },
        body: { email, phone },
      });
    })
  );

  server.registerTool(
    "send_sms",
    {
      title: "Enviar SMS",
      description:
        "AÇÃO DE ESCRITA / COMUNICAÇÃO EXTERNA: envia um SMS pela 55PBX para um ou mais números (gera custo). " +
        "Mostre o texto final e os destinatários ao usuário e só envie após confirmação explícita.",
      inputSchema: {
        numbers: z.array(z.string().regex(/^\d{10,13}$/, "Formato DDD+NÚMERO, só dígitos")).min(1).max(500),
        message: z.string().min(1).max(1600),
      },
      annotations: WRITE,
    },
    wrap(async ({ numbers, message }) =>
      pbxRequest(URLS.sms, {
        method: "POST",
        headers: keyHeader(),
        body: { numbers_destinations: numbers.map((number) => ({ number })), message },
      })
    )
  );

  server.registerTool(
    "send_whatsapp_message",
    {
      title: "Enviar mensagem WhatsApp/Chat",
      description:
        "AÇÃO DE ESCRITA / COMUNICAÇÃO EXTERNA: envia uma mensagem de texto via integração WhatsApp/Chat da 55PBX. " +
        "Mostre o texto final e o destinatário ao usuário e só envie após confirmação explícita.",
      inputSchema: {
        to_phone: phoneE164.describe("Telefone do destinatário em E.164"),
        content: z.string().min(1),
        sender_phone: phoneE164.optional().describe("Número de origem (padrão: PBX55_SENDER_PHONE)"),
        sender_name: z.string().optional().describe("Nome do remetente (padrão: PBX55_SENDER_NAME)"),
      },
      annotations: WRITE,
    },
    wrap(async ({ to_phone, content, sender_phone, sender_name }) => {
      requireConfig("integrationId", "clientId");
      const from = sender_phone || process.env.PBX55_SENDER_PHONE;
      const name = sender_name || process.env.PBX55_SENDER_NAME;
      if (!from || !name) {
        throw new Error("Informe sender_phone e sender_name ou defina PBX55_SENDER_PHONE / PBX55_SENDER_NAME.");
      }
      const token = await getMessagingToken();
      return pbxRequest(URLS.messages, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, Integration: config.integrationId },
        body: {
          type: "text",
          content,
          sender_phone: from,
          sender_name: name,
          conversation_engaged_0_participant_phone: to_phone,
          sentAt: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
          __clientId: config.clientId,
        },
      });
    })
  );

  // ------------------------------------------------------------------ REALTIME (webhook)
  if (realtime) {
    server.registerTool(
      "list_realtime_call_events",
      {
        title: "Ligações recentes (webhook realtime)",
        description:
          "Consulta as ligações recebidas por este servidor via webhook Realtime/EndPoint da 55PBX (início, fim e transferência de cada chamada). " +
          "Só contém ligações ocorridas desde o último reinício do servidor; para histórico use get_report (report_02). " +
          LGPD_NOTE,
        inputSchema: {
          call_id: z.string().optional(),
          phone: z.string().optional().describe("Telefone do cliente (com ou sem DDI/DDD)"),
          branch: z.string().optional().describe("Ramal (branch_mask)"),
          queue: z.string().optional().describe("Trecho do nome da fila"),
          call_type: z.string().optional().describe("Ex.: active, receptive, sms"),
          limit: z.number().int().min(1).max(500).optional().default(50),
        },
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      wrap(async (a) => queryEvents(a))
    );
  }
}
