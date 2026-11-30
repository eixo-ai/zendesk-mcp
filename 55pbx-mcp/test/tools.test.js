import { test, before } from "node:test";
import assert from "node:assert/strict";

// Credenciais fictícias apenas para o teste.
Object.assign(process.env, {
  PBX55_API_KEY: "test-key",
  PBX55_CENTRAL_ID: "1000",
  PBX55_CLIENT_CODE: "cc",
  PBX55_CLIENT_API_KEY: "ck",
  PBX55_DIAL_BEARER_TOKEN: "jwt",
  PBX55_INTEGRATION_ID: "integ",
  PBX55_CLIENT_ID: "cid",
  PBX55_SENDER_PHONE: "+5511999990000",
  PBX55_SENDER_NAME: "Teste",
});

const calls = [];
let nextResponse = () => ({ status: 200, body: {} });
globalThis.fetch = async (url, init = {}) => {
  calls.push({ url: String(url), method: init.method || "GET", headers: init.headers || {}, body: init.body ? JSON.parse(init.body) : undefined });
  const r = nextResponse(String(url));
  return new Response(r.status === 204 ? null : JSON.stringify(r.body), { status: r.status });
};

const { McpServer } = await import("@modelcontextprotocol/sdk/server/mcp.js");
const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
const { InMemoryTransport } = await import("@modelcontextprotocol/sdk/inMemory.js");
const { registerTools } = await import("../src/tools.js");
const { toPbxDate } = await import("../src/client.js");
const { recordEvent } = await import("../src/realtime-store.js");

let client;
before(async () => {
  const server = new McpServer({ name: "t", version: "0" });
  registerTools(server, { realtime: true });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  client = new Client({ name: "c", version: "0" });
  await client.connect(b);
});

const call = async (name, args) => {
  calls.length = 0;
  const r = await client.callTool({ name, arguments: args });
  return { r, json: r.isError ? null : JSON.parse(r.content[0].text), text: r.content[0].text };
};

test("toPbxDate gera o formato da 55PBX", () => {
  assert.equal(toPbxDate("2020-10-05", -3), "Mon Oct 5 2020 00:00:00 GMT -0300");
  assert.equal(toPbxDate("05/10/2020", -3, true), "Mon Oct 5 2020 23:59:59 GMT -0300");
  assert.equal(toPbxDate("2026-11-30 14:05", -3), "Mon Nov 30 2026 14:05:00 GMT -0300");
  assert.throws(() => toPbxDate("2026-02-30", -3));
});

test("lista as ferramentas", async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), [
    "describe_report_fields", "dial_number", "dialer_insert_contacts", "dialer_remove_contacts",
    "get_dialer_list_contacts", "get_queue_agents", "get_report", "get_undialed_contacts",
    "get_whatsapp_data", "list_realtime_call_events", "send_sms", "send_whatsapp_message",
  ]);
});

test("get_report monta a URL com 9 segmentos e header key, e pagina", async () => {
  nextResponse = () => ({ status: 200, body: { reportCount: 3, data_report02: [{ call_id: "1", x: 1 }, { call_id: "2", x: 2 }, { call_id: "3", x: 3 }] } });
  const { json } = await call("get_report", { report: "report_02", date_start: "2020-10-05", date_end: "2020-10-05", max_rows: 2, fields: ["call_id"] });
  assert.equal(
    calls[0].url,
    "https://reportapi02.55pbx.com:50500/api/pbx/reports/metrics/Mon%20Oct%205%202020%2000%3A00%3A00%20GMT%20-0300/Mon%20Oct%205%202020%2023%3A59%3A59%20GMT%20-0300/all_queues/all_numbers/all_agent/report_02/undefined/undefined/-3"
  );
  assert.equal(calls[0].headers.key, "test-key");
  assert.deepEqual(json.data_report02, [{ call_id: "1" }, { call_id: "2" }]);
  assert.equal(json._paginacao.data_report02.total_rows, 3);
});

test("report_06 exige intervalo", async () => {
  const { r } = await call("get_report", { report: "report_06", date_start: "2020-10-05", date_end: "2020-10-05" });
  assert.equal(r.isError, true);
});

test("discadora: inserir contatos com agendamento", async () => {
  nextResponse = () => ({ status: 200, body: { list_id: "L1", total_saved_contacts: 1 } });
  await call("dialer_insert_contacts", {
    name: "teste", campaign_id: "C1",
    contacts: [{ contact_id: "42", phones: [{ area_code: "11", phone: "912345678" }], schedule: "2026-12-01T10:00:00.000Z-0300" }],
  });
  const c = calls[0];
  assert.equal(c.url, "https://ws.55pbx.com:20500/api/dialer/list/create");
  assert.equal(c.method, "POST");
  assert.deepEqual(
    { cc: c.headers.client_code, k: c.headers.api_key, app: c.headers.app_identifier },
    { cc: "cc", k: "ck", app: "55pbx" }
  );
  assert.deepEqual(c.body, {
    name: "teste", campain_id: "C1",
    contact_list: [{ contact_id: "42", phone_list: [{ country_code: "55", area_code: "11", phone: "912345678" }], data_list: [{ field_name: "schedule", field_value: "2026-12-01T10:00:00.000Z-0300" }] }],
  });
});

test("discadora: leitura e remoção", async () => {
  nextResponse = () => ({ status: 200, body: [] });
  await call("get_dialer_list_contacts", { list_id: "L1", mode: "history" });
  assert.equal(calls[0].url, "https://ws.55pbx.com:20500/api/dialer/list/history/L1");
  await call("get_queue_agents", { queue_id: "Q1" });
  assert.equal(calls[0].url, "https://ws.55pbx.com:20500/api/dialer/queue/realtime/Q1");
  assert.equal(calls[0].method, "POST");
  await call("get_undialed_contacts", { campaign_id: "C1", list_ids: [1, 2] });
  assert.deepEqual(calls[0].body, { id_campaign: "C1", id_lists: [1, 2] });
  await call("dialer_remove_contacts", { name: "n", campaign_id: "C1", remove: [{ parameter: "by_id", value: "42" }] });
  assert.equal(calls[0].url, "https://ws.55pbx.com:20500/api/dialer/list/remove");
  assert.deepEqual(calls[0].body.remove_list, [{ parameter: "by_id", value: "42" }]);
});

test("dial_number valida E.164 e envia Bearer", async () => {
  const bad = await call("dial_number", { email: "a@b.com", phone: "11912345678" });
  assert.equal(bad.r.isError, true);
  assert.equal(calls.length, 0);
  nextResponse = () => ({ status: 200, body: { status: "OK", call_id: "x" } });
  await call("dial_number", { email: "a@b.com", phone: "+5511912345678" });
  assert.equal(calls[0].url, "https://ws.55pbx.com:20500/api/pbx/webphone/dial");
  assert.equal(calls[0].headers.Authorization, "Bearer jwt");
});

test("send_sms", async () => {
  nextResponse = () => ({ status: 200, body: { phones_delivered: [] } });
  await call("send_sms", { numbers: ["11912345678"], message: "oi" });
  assert.equal(calls[0].url, "https://ws.55pbx.com:20500/api/new/sms");
  assert.deepEqual(calls[0].body, { numbers_destinations: [{ number: "11912345678" }], message: "oi" });
});

test("send_whatsapp_message obtém token (Basic) e envia", async () => {
  nextResponse = (url) => (url.includes("/client/token") ? { status: 200, body: { token: "T" } } : { status: 200, body: { id: "m1" } });
  await call("send_whatsapp_message", { to_phone: "+5511912345678", content: "olá" });
  assert.equal(calls[0].url, "https://api1.55pbx.com:35500/api/ext/client/token");
  assert.equal(calls[0].headers.Authorization, "Basic " + Buffer.from("1000:test-key").toString("base64"));
  assert.equal(calls[1].url, "https://api1.55pbx.com:30901/ext/messages");
  assert.equal(calls[1].headers.Authorization, "Bearer T");
  assert.equal(calls[1].headers.Integration, "integ");
  assert.equal(calls[1].body.conversation_engaged_0_participant_phone, "+5511912345678");
  assert.equal(calls[1].body.__clientId, "cid");
  // token em cache: segunda chamada não pede token de novo
  await call("send_whatsapp_message", { to_phone: "+5511912345678", content: "de novo" });
  assert.equal(calls.length, 1);
});

test("erros HTTP viram isError", async () => {
  nextResponse = () => ({ status: 400, body: { error: "A chave de api informada não foi localizada na Discadora!" } });
  const { r, text } = await call("get_queue_agents", { queue_id: "Q1" });
  assert.equal(r.isError, true);
  assert.match(text, /400/);
});

test("webhook realtime: consolida pushes por call_id", async () => {
  recordEvent({ call_id: "c1", call_type: "receptive", call_number: "987654321", call_area_code: "11", call_country_code: "55", branch_mask: 5000 });
  recordEvent({ call_id: "c1", call_time: 30, call_status: "atendida" });
  const { json } = await call("list_realtime_call_events", { phone: "+55 11 98765-4321" });
  assert.equal(json.calls.length, 1);
  assert.equal(json.calls[0].pushes, 2);
  assert.equal(json.calls[0].data.call_time, 30);
});
