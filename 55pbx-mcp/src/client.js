// Cliente HTTP para as APIs da 55PBX.
// Referência: https://api-55pbx.readme.io/reference/getting-started-with-your-api
//
// A 55PBX tem várias APIs, cada uma com host, porta e autenticação próprios.
// Todas as credenciais vêm de variáveis de ambiente — nunca do código.

const env = (name) => {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
};

export const config = {
  // Chave gerada no painel admin (Configurações > Integrações > Webservice/API).
  // Usada pela API de Report, pelos dados de WhatsApp e pelo envio de SMS (header "key").
  apiKey: env("PBX55_API_KEY"),
  // Central ID (4 dígitos, canto superior esquerdo do painel admin). Usado no token de Messaging.
  centralId: env("PBX55_CENTRAL_ID"),
  // client_code / api_key fornecidos pelo Suporte 55PBX. Usados pela Discadora e pela Discagem (webphone).
  clientCode: env("PBX55_CLIENT_CODE"),
  clientApiKey: env("PBX55_CLIENT_API_KEY"),
  appIdentifier: env("PBX55_APP_IDENTIFIER") || "55pbx",
  // Bearer JWT exigido pela rota de discagem do webphone (solicitar ao Suporte 55PBX).
  dialBearerToken: env("PBX55_DIAL_BEARER_TOKEN"),
  // Integration ID da integração de WhatsApp/Chat (Integrações > editar > Integration ID).
  integrationId: env("PBX55_INTEGRATION_ID"),
  // ID do cliente na 55PBX (__clientId), solicitado ao Suporte.
  clientId: env("PBX55_CLIENT_ID"),
  // Timeout das consultas de relatório. A 55PBX recomenda até 2h (7200s).
  reportTimeoutMs: Number(env("PBX55_REPORT_TIMEOUT_MS") || 600000),
  defaultTimeoutMs: Number(env("PBX55_TIMEOUT_MS") || 60000),
};

export const URLS = {
  report: "https://reportapi02.55pbx.com:50500/api/pbx/reports/metrics",
  whatsappData: "https://api1.55pbx.com:30901/integrations/data-aggregate/ext/whatsapp-data",
  dialer: "https://ws.55pbx.com:20500/api/dialer",
  webphoneDial: "https://ws.55pbx.com:20500/api/pbx/webphone/dial",
  sms: "https://ws.55pbx.com:20500/api/new/sms",
  messagingToken: "https://api1.55pbx.com:35500/api/ext/client/token",
  messages: "https://api1.55pbx.com:30901/ext/messages",
};

export class MissingConfigError extends Error {}

export function requireConfig(...names) {
  const map = {
    apiKey: "PBX55_API_KEY",
    centralId: "PBX55_CENTRAL_ID",
    clientCode: "PBX55_CLIENT_CODE",
    clientApiKey: "PBX55_CLIENT_API_KEY",
    dialBearerToken: "PBX55_DIAL_BEARER_TOKEN",
    integrationId: "PBX55_INTEGRATION_ID",
    clientId: "PBX55_CLIENT_ID",
  };
  const missing = names.filter((n) => !config[n]).map((n) => map[n] || n);
  if (missing.length) {
    throw new MissingConfigError(
      `Configuração ausente para esta ferramenta: ${missing.join(", ")}. Defina como variável de ambiente do servidor MCP.`
    );
  }
}

async function parseBody(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export async function pbxRequest(url, { method = "GET", headers = {}, body, timeoutMs } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      Accept: "application/json",
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs || config.defaultTimeoutMs),
  });
  const data = await parseBody(res);
  if (!res.ok) {
    throw new Error(`55PBX API erro ${res.status} ${res.statusText}: ${JSON.stringify(data).slice(0, 2000)}`);
  }
  if (res.status === 204) return { ok: true, status: 204 };
  return data;
}

export function dialerHeaders() {
  requireConfig("clientCode", "clientApiKey");
  return {
    client_code: config.clientCode,
    api_key: config.clientApiKey,
    app_identifier: config.appIdentifier,
  };
}

export function keyHeader() {
  requireConfig("apiKey");
  return { key: config.apiKey };
}

// Token de Messaging: POST com Basic auth (username = Central ID, password = token de API).
// Expira em 1h; guardamos em memória por 55 min.
let messagingToken = null;
export async function getMessagingToken() {
  requireConfig("centralId", "apiKey");
  if (messagingToken && messagingToken.expiresAt > Date.now()) return messagingToken.value;
  const basic = Buffer.from(`${config.centralId}:${config.apiKey}`).toString("base64");
  const data = await pbxRequest(URLS.messagingToken, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}` },
  });
  if (!data || !data.token) {
    throw new Error("A 55PBX não retornou um token de Messaging.");
  }
  messagingToken = { value: data.token, expiresAt: Date.now() + 55 * 60 * 1000 };
  return messagingToken.value;
}

// ---------- Datas da API de Report ----------
// A API espera datas no formato "Mon Oct 5 2020 00:00:00 GMT -0300" dentro do path.
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n) => String(n).padStart(2, "0");

/**
 * Converte "AAAA-MM-DD", "AAAA-MM-DD HH:mm[:ss]", "AAAA-MM-DDTHH:mm[:ss]" ou "DD/MM/AAAA [HH:mm[:ss]]"
 * (horário local do fuso informado) para o formato da 55PBX.
 */
export function toPbxDate(input, timezoneHours, endOfDay = false) {
  const s = String(input).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  let y, mo, d, hh, mi, ss;
  if (m) {
    [, y, mo, d, hh, mi, ss] = m;
  } else {
    m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
    if (!m) {
      throw new Error(`Data inválida: "${input}". Use AAAA-MM-DD, AAAA-MM-DD HH:mm ou DD/MM/AAAA HH:mm.`);
    }
    [, d, mo, y, hh, mi, ss] = m;
  }
  const hasTime = hh !== undefined;
  const H = hasTime ? Number(hh) : endOfDay ? 23 : 0;
  const M = hasTime ? Number(mi) : endOfDay ? 59 : 0;
  const S = hasTime ? Number(ss || 0) : endOfDay ? 59 : 0;
  // Dia da semana calculado pela data civil (independe do fuso do servidor).
  const civil = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  if (civil.getUTCMonth() !== Number(mo) - 1) throw new Error(`Data inválida: "${input}".`);
  const tz = Number(timezoneHours);
  const sign = tz < 0 ? "-" : "+";
  const abs = Math.abs(tz);
  const tzStr = `${sign}${pad(Math.floor(abs))}${pad(Math.round((abs % 1) * 60))}`;
  return `${DOW[civil.getUTCDay()]} ${MON[civil.getUTCMonth()]} ${civil.getUTCDate()} ${civil.getUTCFullYear()} ${pad(H)}:${pad(M)}:${pad(S)} GMT ${tzStr}`;
}

export function reportUrl({ dateStart, dateEnd, queue, number, agent, report, quizId, interval, timezone }) {
  // Ordem dos segmentos conforme o exemplo oficial de "Filtros para a Requisição":
  // /{date_start}/{date_end}/{queue}/{number}/{agent}/{report}/{quiz_id}/{interval}/{timezone}
  const segs = [dateStart, dateEnd, queue, number, agent, report, quizId, interval, String(timezone)];
  return `${URLS.report}/${segs.map((s) => encodeURIComponent(s)).join("/")}`;
}
