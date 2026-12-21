(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const WHATS = '5543999149922';
  const whats = t => `https://wa.me/${WHATS}?text=${encodeURIComponent(t)}`;
  document.querySelectorAll('[data-wa]').forEach(a => { a.href = whats(a.dataset.wa); });

  // Menu do celular
  const menu = $('#menu'), menuBtn = $('.menu-btn');
  const abrir = v => { menu.classList.toggle('aberto', v); menuBtn.setAttribute('aria-expanded', v); menuBtn.textContent = v ? 'Fechar' : 'Menu'; };
  menuBtn.onclick = () => abrir(!menu.classList.contains('aberto'));
  menu.onclick = e => { if (e.target.closest('a')) abrir(false); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('aberto')) { abrir(false); menuBtn.focus(); } });

  $('#form').onsubmit = e => {
    e.preventDefault();
    const d = new FormData(e.target);
    location.href = whats(`Olá! Quero assinar o plano de 1000 mega da NetMax.\nNome: ${d.get('nome')}\nEndereço: ${d.get('rua')}, ${d.get('bairro')}`);
  };

  // ---------- Monitor de ping ----------
  // O navegador não envia ICMP. "Sua conexão" mede o tempo de ida e volta de
  // uma requisição HTTPS pequena, com a conexão já aberta.
  const MAX = 40, INTERVALO = 2000, LIMITE = 3000;
  const DESTINOS = [
    { nome: 'Cloudflare', uso: 'Sites e aplicativos', url: 'https://www.cloudflare.com/cdn-cgi/trace', base: 14 },
    { nome: 'Google', uso: 'Busca, e-mail e Drive', url: 'https://www.google.com/generate_204', base: 13 },
    { nome: 'YouTube', uso: 'Vídeos', url: 'https://www.youtube.com/generate_204', base: 13 },
    { nome: 'Twitch', uso: 'Transmissões ao vivo', url: 'https://www.twitch.tv/favicon.ico', base: 18 },
    { nome: 'Amazon São Paulo', uso: 'Servidores na nuvem', url: 'https://dynamodb.sa-east-1.amazonaws.com/ping', base: 16 },
    { nome: 'Globo', uso: 'Notícias e vídeos', url: 'https://www.globo.com/favicon.ico', base: 17 },
  ];
  // Cada série guarda números em ms, ou null quando a medição falhou.
  const voce = DESTINOS.map(() => []), rede = DESTINOS.map(() => []);
  const aquecido = DESTINOS.map(() => false);
  const simular = i => DESTINOS[i].base + Math.random() * 2.5 + (Math.random() < .05 ? 9 : 0);
  rede.forEach((s, i) => { for (let k = 0; k < MAX; k++) s.push(simular(i)); });

  let fonte = 'voce', sel = 0, pausado = false, cursor = null;
  const series = () => fonte === 'voce' ? voce : rede;
  const guardar = (s, v) => { s.push(v); if (s.length > MAX) s.shift(); };

  async function pedir(url) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), LIMITE), ini = performance.now();
    try {
      await fetch(`${url}?_=${Date.now()}`, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: c.signal });
      return performance.now() - ini;
    } catch { return null; } finally { clearTimeout(t); }
  }
  async function medir(i) {
    // A primeira requisição inclui DNS e TLS, então é descartada.
    if (!aquecido[i]) { aquecido[i] = await pedir(DESTINOS[i].url) !== null; if (!aquecido[i]) return guardar(voce[i], null); }
    const v = await pedir(DESTINOS[i].url);
    if (v === null) aquecido[i] = false;
    if (!document.hidden) guardar(voce[i], v);
  }

  const mediana = a => { const o = [...a].sort((x, y) => x - y), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };
  function resumo(s) {
    const ok = s.filter(v => v !== null), rec = ok.slice(-10);
    let soma = 0; for (let k = 1; k < rec.length; k++) soma += Math.abs(rec[k] - rec[k - 1]);
    return { ping: s.length && s.at(-1) !== null ? mediana(rec) : null, variacao: rec.length > 1 ? soma / (rec.length - 1) : null, perda: s.length ? 100 * (s.length - ok.length) / s.length : null };
  }
  const n = v => v === null ? '--' : Math.round(v);
  function estado(s) {
    if (!s.length) return 'Medindo';
    const p = resumo(s).ping;
    return p === null ? '✕ Sem resposta' : p <= 40 ? '● Ótimo' : p <= 80 ? '● Bom' : p <= 150 ? '▲ Regular' : '▲ Alto';
  }

  // Pontos alinhados à direita; falhas interrompem a linha.
  const px = (k, len, w, x0 = 0, max = MAX) => x0 + (w - x0) * (max - len + k) / (max - 1);
  function caminho(s, w, y, x0, max = MAX) {
    let d = '', solto = true;
    s.forEach((v, k) => { if (v === null) { solto = true; return; } d += `${solto ? 'M' : 'L'}${px(k, s.length, w, x0, max).toFixed(1)} ${y(v).toFixed(1)}`; solto = false; });
    return d;
  }
  const teto = s => { const m = Math.max(...s.filter(v => v !== null), 0) * 1.15; return [20, 40, 60, 100, 200, 400, 800, 1600].find(t => t >= m) || 3000; };
  const mini = (s, w, h, esp, max) => { const t = teto(s); return `<path d="${caminho(s, w - 2, v => h - 3 - (h - 6) * Math.min(v / t, 1), 0, max)}" fill="none" stroke="#fdc800" stroke-width="${esp}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`; };

  const lista = $('#destinos');
  lista.innerHTML = DESTINOS.map((d, i) => `<button class="destino" data-i="${i}" aria-pressed="false"><span><strong>${d.nome}</strong><small></small></span><svg viewBox="0 0 84 28" aria-hidden="true"></svg><span class="v"><b>--</b> ms<em></em></span></button>`).join('');
  const linhas = [...lista.children];
  lista.onclick = e => { const b = e.target.closest('.destino'); if (b) { sel = +b.dataset.i; cursor = null; desenhar(); } };

  const area = $('#grafico'), svg = area.querySelector('svg'), dica = area.querySelector('.dica'), X0 = 36;
  function desenharGrafico() {
    const s = series()[sel], w = area.clientWidth, h = area.clientHeight, t = teto(s), y = v => h - 10 - (h - 24) * Math.min(v / t, 1);
    let o = '';
    for (const g of [0, t / 2, t]) o += `<line x1="${X0}" x2="${w}" y1="${y(g)}" y2="${y(g)}" stroke="#3a3a34"/><text x="${X0 - 8}" y="${y(g) + 4}" text-anchor="end">${g}</text>`;
    o += `<path d="${caminho(s, w - 4, y, X0)}" fill="none" stroke="#fdc800" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.forEach((v, k) => { if (v === null) o += `<text x="${px(k, s.length, w - 4, X0)}" y="${y(0) - 6}" text-anchor="middle">✕</text>`; });
    dica.hidden = true;
    const k = cursor === null ? s.length - 1 : cursor - (MAX - s.length);
    if (k >= 0 && k < s.length) {
      const x = px(k, s.length, w - 4, X0), v = s[k];
      if (cursor !== null) {
        o += `<line x1="${x}" x2="${x}" y1="24" y2="${h - 10}" stroke="#c4c3ba"/>`;
        dica.textContent = v === null ? 'Sem resposta' : `${v.toFixed(1).replace('.', ',')} ms`;
        dica.hidden = false; dica.style.left = `${Math.max(X0 + 30, Math.min(w - 50, x))}px`;
      }
      if (v !== null) o += `<circle cx="${x}" cy="${y(v)}" r="5" fill="#fdc800" stroke="#1b1b18" stroke-width="2"/>`;
    }
    svg.innerHTML = o;
  }
  function desenhar() {
    const todas = series(), r = resumo(todas[sel]);
    $('#g-nome').textContent = DESTINOS[sel].nome + (fonte === 'rede' ? ' (simulado)' : '');
    $('#n-ping').textContent = n(r.ping); $('#n-var').textContent = n(r.variacao); $('#n-perda').textContent = n(r.perda);
    area.setAttribute('aria-label', `Últimas medições até ${DESTINOS[sel].nome}. Ping atual: ${n(r.ping)} ms.`);
    linhas.forEach((b, i) => {
      b.setAttribute('aria-pressed', i === sel);
      b.querySelector('small').textContent = DESTINOS[i].uso;
      b.querySelector('b').textContent = n(resumo(todas[i]).ping);
      b.querySelector('em').textContent = estado(todas[i]);
      b.querySelector('svg').innerHTML = mini(todas[i], 84, 28, 1.5);
    });
    desenharGrafico();
    const h = resumo(voce[0]);
    $('#hero-ms').textContent = n(h.ping);
    $('#hero-linha').innerHTML = mini(voce[0].slice(-14), 320, 80, 3, 14);
    $('#hero-info').textContent = voce[0].length && h.ping === null ? 'Sem resposta agora. Ver o monitor' : 'Medido da sua conexão até a Cloudflare. Ver o monitor';
  }
  area.onpointermove = e => { const b = area.getBoundingClientRect(); cursor = Math.max(0, Math.min(MAX - 1, Math.round((e.clientX - b.left - X0) / (b.width - X0 - 4) * (MAX - 1)))); desenharGrafico(); };
  area.onpointerleave = area.onblur = () => { cursor = null; desenharGrafico(); };
  area.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); cursor = Math.max(MAX - series()[sel].length, Math.min(MAX - 1, (cursor ?? MAX) + d)); desenharGrafico(); };

  const TEXTOS = {
    voce: ['Medição real, feita agora do aparelho em que você está para cada destino.', 'O navegador não faz o ping comum (ICMP). Aqui medimos a ida e volta de um pedido HTTPS, que costuma dar alguns milissegundos a mais. O Wi-Fi da sua casa também entra na conta.'],
    rede: ['Exemplo com números simulados. No site definitivo, esta aba mostraria o ping medido de dentro da rede da NetMax.', 'A ideia é que os números venham do Zabbix da NetMax, que já faz ping de verdade, sem depender do Wi-Fi do cliente.'],
  };
  const abas = [...document.querySelectorAll('[role=tab]')];
  function trocar(f) {
    fonte = f; cursor = null;
    abas.forEach(a => { const v = a.dataset.fonte === f; a.setAttribute('aria-selected', v); a.tabIndex = v ? 0 : -1; if (v) $('#painel').setAttribute('aria-labelledby', a.id); });
    $('#painel').classList.toggle('exemplo', f === 'rede');
    [$('#origem').textContent, $('#nota').textContent] = TEXTOS[f];
    desenhar();
  }
  abas.forEach((a, i) => {
    a.onclick = () => trocar(a.dataset.fonte);
    a.onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const o = abas[1 - i]; trocar(o.dataset.fonte); o.focus(); } };
  });
  $('#pausa').onclick = e => { pausado = !pausado; e.target.textContent = pausado ? 'Continuar' : 'Pausar'; };

  // Só mede o que está na tela, para não gastar os dados de quem está no celular.
  const visivel = { inicio: true, monitor: false };
  const obs = new IntersectionObserver(l => l.forEach(x => { visivel[x.target.id] = x.isIntersecting; }));
  obs.observe($('#inicio')); obs.observe($('#monitor'));
  async function ciclo() {
    if (!document.hidden && !pausado) {
      if (visivel.monitor && fonte === 'rede') rede.forEach((s, i) => guardar(s, simular(i)));
      // Um destino por vez, para uma medição não atrapalhar a outra.
      const quais = visivel.monitor && fonte === 'voce' ? DESTINOS.keys() : visivel.inicio ? [0] : [];
      for (const i of quais) { await medir(i); if (cursor === null || i !== sel) desenhar(); }
      desenhar();
    }
    // As primeiras medições são mais rápidas, para o gráfico já nascer com linha.
    setTimeout(ciclo, fonte === 'voce' && voce[visivel.monitor ? DESTINOS.length - 1 : 0].length < 14 ? 300 : INTERVALO);
  }
  addEventListener('resize', desenharGrafico);
  trocar('voce'); ciclo();
})();
