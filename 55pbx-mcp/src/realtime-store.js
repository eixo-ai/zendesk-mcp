// Armazena em memória os eventos de ligação recebidos pelo webhook "Realtime / EndPoint" da 55PBX
// (manual integration_endpoint.pdf). Os dados se perdem quando o servidor reinicia.
//
// Fluxo da 55PBX: para cada ligação são enviados 2 pushes (início e fim) e, se houver
// transferência, um 3º com call_transfer_id preenchido. Guardamos o último estado por call_id
// e também o histórico de pushes.

const MAX_CALLS = Number(process.env.PBX55_WEBHOOK_MAX_CALLS || 1000);

const calls = new Map(); // call_id -> { call_id, first_received_at, last_received_at, pushes, data }

export function recordEvent(payload) {
  const items = Array.isArray(payload) ? payload : [payload];
  let stored = 0;
  for (const raw of items) {
    if (!raw || typeof raw !== "object") continue;
    const callId = String(raw.call_id ?? raw.CALL_ID ?? `sem-id-${Date.now()}-${Math.random()}`);
    const now = new Date().toISOString();
    const prev = calls.get(callId);
    const entry = prev
      ? { ...prev, last_received_at: now, pushes: prev.pushes + 1, data: { ...prev.data, ...raw } }
      : { call_id: callId, first_received_at: now, last_received_at: now, pushes: 1, data: raw };
    calls.delete(callId); // reinsere no fim (mais recente)
    calls.set(callId, entry);
    stored++;
  }
  while (calls.size > MAX_CALLS) {
    calls.delete(calls.keys().next().value);
  }
  return stored;
}

const digits = (s) => String(s ?? "").replace(/\D/g, "");

export function queryEvents({ call_id, phone, branch, queue, call_type, limit = 50 } = {}) {
  let list = [...calls.values()].reverse(); // mais recentes primeiro
  if (call_id) list = list.filter((c) => c.call_id === call_id || c.data.call_transfer_id === call_id);
  if (phone) {
    const p = digits(phone);
    list = list.filter((c) => {
      const full = digits(`${c.data.call_country_code ?? ""}${c.data.call_area_code ?? ""}${c.data.call_number ?? ""}`);
      const num = digits(c.data.call_number);
      return full.endsWith(p) || (num.length >= 8 && p.endsWith(num));
    });
  }
  if (branch) list = list.filter((c) => String(c.data.branch_mask) === String(branch));
  if (queue) list = list.filter((c) => String(c.data.call_queue ?? "").toLowerCase().includes(String(queue).toLowerCase()));
  if (call_type) list = list.filter((c) => String(c.data.call_type ?? "").toLowerCase() === call_type.toLowerCase());
  return { total_in_memory: calls.size, returned: Math.min(limit, list.length), calls: list.slice(0, limit) };
}
