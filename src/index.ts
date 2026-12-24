// Otak pencarian Horax: SQL (pengetahuan sendiri) dulu, lalu Wikipedia Indonesia.
const json = (jawaban: string, sumber = '') => Response.json({ jawaban, sumber });

export default {
  async fetch(req: Request, env: { DB?: any }): Promise<Response> {
    const q = (new URL(req.url).searchParams.get('q') ?? '').toLowerCase()
      .replace(/^(cari|apa itu|siapa)\s+/, '').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().slice(0, 100);
    if (!q) return json('Tulis: cari <sesuatu>');
    if (env.DB) {
      const row = await env.DB.prepare('SELECT jawaban FROM pengetahuan WHERE ? LIKE \'%\' || kunci || \'%\' LIMIT 1').bind(q).first().catch(() => null);
      if (row) return json(row.jawaban as string, 'Pengetahuan Horax');
    }
    const api = 'https://id.wikipedia.org/w/api.php?action=query&format=json&generator=search&gsrlimit=1&prop=extracts&exintro&explaintext&exsentences=3&gsrsearch=' + encodeURIComponent(q);
    const res = await fetch(api, { headers: { 'User-Agent': 'HoraxOtak/1.0' } });
    if (!res.ok) return json('Pencarian sedang tidak bisa dipakai.');
    const page: any = Object.values(((await res.json()) as any).query?.pages ?? {})[0];
    return page?.extract ? json(page.extract, 'https://id.wikipedia.org/?curid=' + page.pageid) : json('Tidak ketemu. Coba kata lain.');
  }
};
