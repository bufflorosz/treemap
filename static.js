'use strict';
// 정적 페이지 전용: 서버의 /api/ 응답을 data/ 의 압축 파일에서 만들어 준다
(() => {
  // github.io 에 올리는 페이지의 네모 지도 위에만 연한 워터마크를 깐다
  const mark = "<svg xmlns='http://www.w3.org/2000/svg' width='340' height='200'><text x='170' y='105' text-anchor='middle' transform='rotate(-25 170 100)' font-family='sans-serif' font-size='28' font-weight='700' fill='white' fill-opacity='0.22' stroke='black' stroke-opacity='0.06'>treemap.mooo.com</text></svg>";
  const style = document.createElement('style');
  style.textContent = `.mixwrap::after{content:'';position:absolute;inset:0;pointer-events:none;background:url("data:image/svg+xml,${encodeURIComponent(mark)}") repeat}`;
  document.head.append(style);

  const real = window.fetch.bind(window);
  const unzip = async (url) => {
    const res = await real(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).text();
  };
  const chunks = new Map();
  const stock = async (id) => {
    const n = id % 256;
    if (!chunks.has(n)) chunks.set(n, unzip(`data/${n}.json.gz`).then(JSON.parse).catch((e) => { chunks.delete(n); throw e; }));
    return (await chunks.get(n))[id] ?? [[], { dividends: [], holdings: null }];
  };
  window.fetch = async (url, options) => {
    const found = String(url).match(/^\/api\/(list|bars|detail|spark)\/?(.*)$/);
    if (!found) return real(url, options);
    const [, what, rest] = found;
    if (what === 'list') return new Response(await unzip('data/list.json.gz'));
    if (what === 'spark') {
      const out = {};
      await Promise.all(rest.split(',').map(Number).map(async (id) => {
        const [bars] = await stock(id);
        const last = bars.length - 1;
        out[id] = bars.filter((_, i) => (last - i) % 5 === 0).map((b) => [b[0], b[1]]);
      }));
      return new Response(JSON.stringify(out));
    }
    return new Response(JSON.stringify((await stock(Number(rest)))[what === 'bars' ? 0 : 1]));
  };
})();
