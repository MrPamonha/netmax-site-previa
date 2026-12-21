// Medição de ping no navegador. O navegador não envia ICMP, então medimos a
// ida e volta de um pedido HTTPS HEAD (sem corpo) com a conexão já aberta.
window.Medidor = (() => {
  const LIMITE = 2500, aquecidos = new Set();
  async function pedir(url) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), LIMITE), ini = performance.now();
    try {
      await fetch(`${url}?_=${Date.now()}`, { method: 'HEAD', mode: 'no-cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: c.signal });
      return performance.now() - ini;
    } catch { return null; } finally { clearTimeout(t); }
  }
  // Devolve ms, ou null se falhou. O primeiro pedido inclui DNS e TLS e é descartado.
  async function medir(url) {
    if (!aquecidos.has(url)) { if (await pedir(url) === null) return null; aquecidos.add(url); }
    const v = await pedir(url);
    if (v === null) aquecidos.delete(url);
    return v;
  }
  const mediana = a => { if (!a.length) return null; const o = [...a].sort((x, y) => x - y), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };
  const teto = s => { const m = Math.max(...s.filter(v => v !== null), 0) * 1.15; return [20, 40, 60, 100, 200, 400, 800, 1600].find(t => t >= m) || 3000; };
  // Pontos alinhados à direita; falhas interrompem a linha.
  const px = (k, len, w, x0, max) => x0 + (w - x0) * (max - len + k) / (max - 1);
  function caminho(s, w, y, x0, max) {
    let d = '', solto = true;
    s.forEach((v, k) => { if (v === null) { solto = true; return; } d += `${solto ? 'M' : 'L'}${px(k, s.length, w, x0, max).toFixed(1)} ${y(v).toFixed(1)}`; solto = false; });
    return d;
  }
  const mini = (s, w, h, esp, max) => { const t = teto(s); return `<path d="${caminho(s, w - 2, v => h - 3 - (h - 6) * Math.min(v / t, 1), 0, max)}" fill="none" stroke="#fdc800" stroke-width="${esp}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`; };
  return { medir, mediana, teto, px, caminho, mini };
})();
