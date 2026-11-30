import { humanizeError } from '../../utils/humanize.js';

const API_BASE = '/api';

function buildSafeError(res, json, fallback) {
  const rawMessage =
    (typeof json?.error?.message === 'string' && json.error.message) ||
    (typeof json?.message === 'string' && json.message) ||
    (typeof json?.error === 'string' && json.error) ||
    undefined;
  const code = json?.error?.code || json?.code;
  const err = new Error(
    humanizeError({ status: res.status, code, data: json, message: rawMessage }, fallback)
  );
  err.status = res.status;
  err.code = code;
  return err;
}

export async function initJurySession(juryToken) {
  const res = await fetch(`${API_BASE}/jury/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ juryToken }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw buildSafeError(res, json, 'Gagal memulai sesi juri. Periksa token dan coba lagi.');
  }
  return json?.data || json;
}

export async function simulateTicketTime({ ticketId, shiftHours, sessionToken }) {
  const res = await fetch(`${API_BASE}/jury/tickets/${encodeURIComponent(ticketId)}/simulate-time`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-jury-token': sessionToken,
    },
    body: JSON.stringify({ shiftHours: Number(shiftHours) }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw buildSafeError(res, json, 'Gagal mempercepat waktu tiket simulasi.');
  }
  return json?.data || json;
}

export async function resetDemoDatabase(sessionToken) {
  const res = await fetch(`${API_BASE}/jury/reset`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-jury-token': sessionToken,
    },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw buildSafeError(res, json, 'Gagal mereset data simulasi demo.');
  }
  return json?.data || json;
}

export async function fetchSampleManifest() {
  const res = await fetch('/samples/manifest.json');
  if (!res.ok) {
    throw new Error('Gagal memuat manifest foto sampel');
  }
  return res.json();
}
