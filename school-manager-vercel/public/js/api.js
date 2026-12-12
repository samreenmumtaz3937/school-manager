/* Talks to the Node.js server (which talks to PostgreSQL) */
async function api(method, url, body) {
  let r;
  try {
    r = await fetch('/api' + url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch (e) {
    throw new Error('Cannot reach the server. Is it running?');
  }
  let data = null;
  try { data = await r.json(); } catch (e) { /* empty body */ }
  if (!r.ok) throw new Error((data && data.error) || 'Request failed (' + r.status + ')');
  return data;
}
