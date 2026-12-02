const site = 'https://auto-servicio-bolonia.formalash5.chatgpt.site';
const headers = { 'Cache-Control': 'no-store' };

export default async function handler(request) {
  const origin = new URL(request.url).origin;
  if (request.method !== 'POST') {
    return Response.json({ error: 'Método no permitido' }, {
      status: 405, headers: { ...headers, Allow: 'POST' },
    });
  }
  if (
    request.headers.get('Origin') !== origin ||
    !request.headers.get('Content-Type')?.startsWith('application/json')
  ) {
    return Response.json({ error: 'Solicitud inválida' }, { status: 403, headers });
  }

  try {
    const response = await fetch(site + '/api/solicitudes', {
      method: 'POST',
      headers: { Origin: site, 'Content-Type': 'application/json' },
      body: await request.text(),
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 201) {
      const { id } = await response.json();
      return Response.json({ id }, { status: 201, headers });
    }
    if (response.status === 400) {
      return Response.json({ error: 'Revisá los datos.' }, { status: 400, headers });
    }
  } catch {
    // The browser can retry the same request ID if the upstream is unavailable.
  }
  return Response.json({ error: 'No se pudo registrar la solicitud.' }, { status: 502, headers });
}
