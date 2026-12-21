(() => {
  'use strict';
  const $ = s => document.querySelector(s), { medir, mediana, teto, px, caminho, mini } = Medidor;
  const MAX = 60, INTERVALO = 2000, PARAR_APOS = 15 * 60 * 1000;
  const DESTINOS = [
    { g: 'Vídeos', nome: 'YouTube', url: 'https://www.youtube.com/generate_204', base: 13 },
    { g: 'Vídeos', nome: 'Twitch', url: 'https://www.twitch.tv/favicon.ico', base: 18 },
    { g: 'Vídeos', nome: 'TikTok', url: 'https://www.tiktok.com/favicon.ico', base: 21 },
    { g: 'Vídeos', nome: 'Globo', url: 'https://www.globo.com/favicon.ico', base: 17 },
    { g: 'Jogos', nome: 'Amazon São Paulo', url: 'https://gamelift.sa-east-1.amazonaws.com/ping', base: 16 },
    { g: 'Jogos', nome: 'Xbox', url: 'https://www.xbox.com/favicon.ico', base: 24 },
    { g: 'Jogos', nome: 'PlayStation', url: 'https://www.playstation.com/favicon.ico', base: 27 },
    { g: 'Jogos', nome: 'EA', url: 'https://www.ea.com/favicon.ico', base: 26 },
    { g: 'Dia a dia', nome: 'Google', url: 'https://www.google.com/generate_204', base: 13 },
    { g: 'Dia a dia', nome: 'Cloudflare', url: 'https://www.cloudflare.com/cdn-cgi/trace', base: 14 },
    { g: 'Dia a dia', nome: 'Mercado Livre', url: 'https://www.mercadolivre.com.br/favicon.ico', base: 18 },
    { g: 'Dia a dia', nome: 'UOL', url: 'https://www.uol.com.br/favicon.ico', base: 25 },
  ];
  const simular = i => DESTINOS[i].base + Math.random() * 2.5 + (Math.random() < .04 ? 9 : 0);
  // Cada série guarda números em ms, ou null quando a medição falhou.
  const dados = { voce: DESTINOS.map(() => []), rede: DESTINOS.map((_, i) => Array.from({ length: MAX }, () => simular(i))) };
  const eventos = [], falhou = DESTINOS.map(() => false);
  let fonte = 'voce', sel = 0, pausado = false, cursor = null, inicio = Date.now(), minhaRede = null;
  const guardar = (s, v) => { s.push(v); if (s.length > MAX) s.shift(); };
  const n = v => v === null || !isFinite(v) ? '--' : Math.round(v);
  const oks = s => s.filter(v => v !== null);
  function resumo(s) {
    const ok = oks(s), rec = ok.slice(-10);
    let soma = 0; for (let k = 1; k < rec.length; k++) soma += Math.abs(rec[k] - rec[k - 1]);
    return { ping: s.length && s.at(-1) !== null ? mediana(rec) : null, variacao: rec.length > 1 ? soma / (rec.length - 1) : null, perda: s.length ? 100 * (s.length - ok.length) / s.length : null, min: ok.length ? Math.min(...ok) : null, max: ok.length ? Math.max(...ok) : null };
  }
  // 0 ótimo, 1 bom, 2 regular, 3 ruim
  const NIVEL = [['●', 'Ótimo'], ['●', 'Bom'], ['▲', 'Regular'], ['▲', 'Ruim']];
  const nivel = p => p <= 40 ? 0 : p <= 80 ? 1 : p <= 150 ? 2 : 3;
  // Limites de ping, variação e falhas para cada uso
  const USOS = [
    { nome: 'Jogar online', p: [40, 80, 150], v: [10, 20, 40], f: [1, 3, 6] },
    { nome: 'Chamada de vídeo', p: [80, 150, 250], v: [20, 35, 60], f: [2, 4, 8] },
    { nome: 'Filmes e TV', p: [120, 220, 400], v: [50, 90, 150], f: [3, 6, 12] },
    { nome: 'Navegar', p: [100, 200, 350], v: [60, 100, 180], f: [3, 8, 15] },
  ];
  const faixa = (x, l) => { const k = l.findIndex(t => x <= t); return k < 0 ? 3 : k; };
  const FRASES = ['Sua conexão está ótima', 'Sua conexão está boa', 'Sua conexão está irregular', 'Sua conexão está com problema'];

  function geral() {
    const rs = dados[fonte].filter(s => s.length > 2).map(resumo); if (!rs.length) return null;
    const pings = rs.map(r => r.ping).filter(v => v !== null);
    if (!pings.length) return { fora: true };
    return { ping: mediana(pings), variacao: mediana(rs.map(r => r.variacao).filter(v => v !== null)) ?? 0, perda: mediana(rs.map(r => r.perda)) };
  }

  // Lista de destinos, agrupada
  const lista = $('#destinos');
  lista.innerHTML = [...new Set(DESTINOS.map(d => d.g))].map(g => `<h3>${g}</h3>` + DESTINOS.map((d, i) => d.g !== g ? '' : `<button class="destino" data-i="${i}"><strong>${d.nome}</strong><svg viewBox="0 0 72 28" aria-hidden="true"></svg><em></em><span class="v"><b>--</b> ms</span></button>`).join('')).join('');
  const linhas = [...lista.querySelectorAll('.destino')].sort((a, b) => a.dataset.i - b.dataset.i);
  lista.onclick = e => { const b = e.target.closest('.destino'); if (b) { sel = +b.dataset.i; cursor = null; desenhar(); } };

  const area = $('#grafico'), svg = area.querySelector('svg'), dica = area.querySelector('.dica'), X0 = 36;
  function desenharGrafico() {
    const s = dados[fonte][sel], w = area.clientWidth, h = area.clientHeight, t = teto(s), y = v => h - 10 - (h - 24) * Math.min(v / t, 1);
    let o = '';
    for (const g of [0, t / 2, t]) o += `<line x1="${X0}" x2="${w}" y1="${y(g)}" y2="${y(g)}" stroke="#3a3a34"/><text x="${X0 - 8}" y="${y(g) + 4}" text-anchor="end">${g}</text>`;
    o += `<path d="${caminho(s, w - 6, y, X0, MAX)}" fill="none" stroke="#fdc800" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.forEach((v, k) => { if (v === null) o += `<text x="${px(k, s.length, w - 6, X0, MAX)}" y="${y(0) - 6}" text-anchor="middle">✕</text>`; });
    dica.hidden = true;
    const k = cursor === null ? s.length - 1 : cursor - (MAX - s.length);
    if (k >= 0 && k < s.length) {
      const x = px(k, s.length, w - 6, X0, MAX), v = s[k];
      if (cursor !== null) {
        o += `<line x1="${x}" x2="${x}" y1="28" y2="${h - 10}" stroke="#c4c3ba"/>`;
        dica.textContent = v === null ? 'Sem resposta' : `${v.toFixed(1).replace('.', ',')} ms`;
        dica.hidden = false; dica.style.left = `${Math.max(X0 + 30, Math.min(w - 50, x))}px`;
      }
      if (v !== null) o += `<circle cx="${x}" cy="${y(v)}" r="5" fill="#fdc800" stroke="#1b1b18" stroke-width="2"/>`;
    }
    svg.innerHTML = o;
  }

  function desenhar() {
    const todas = dados[fonte], r = resumo(todas[sel]), d = DESTINOS[sel], g = geral();
    $('#g-nome').textContent = d.nome + (fonte === 'rede' ? ' (simulado)' : '');
    for (const [id, v] of [['ping', r.ping], ['min', r.min], ['max', r.max], ['var', r.variacao], ['perda', r.perda]]) $(`#n-${id}`).textContent = n(v);
    area.setAttribute('aria-label', `Ping até ${d.nome} nos últimos minutos. Agora: ${n(r.ping)} ms.`);
    linhas.forEach((b, i) => {
      const s = todas[i], p = resumo(s).ping;
      b.setAttribute('aria-pressed', i === sel);
      b.querySelector('b').textContent = n(p);
      b.querySelector('em').textContent = !s.length ? 'Medindo' : p === null ? '✕ Falhou' : NIVEL[nivel(p)].join(' ');
      b.querySelector('svg').innerHTML = mini(s.slice(-24), 72, 28, 1.5, 24);
    });
    const niveis = USOS.map(u => !g ? null : g.fora ? 3 : Math.max(faixa(g.ping, u.p), faixa(g.variacao, u.v), faixa(g.perda, u.f)));
    $('#usos').innerHTML = USOS.map((u, i) => `<li><span>${u.nome}</span><b>${niveis[i] === null ? 'Medindo' : NIVEL[niveis[i]].join(' ')}</b></li>`).join('');
    const frase = pausado ? 'Monitor pausado' : fonte === 'rede' ? 'Rede NetMax: exemplo de tela' : !g ? 'Medindo a sua conexão' : g.fora ? 'Sem resposta da internet' : FRASES[niveis[0]];
    if ($('#frase').textContent !== frase) $('#frase').textContent = frase;
    const ev = fonte === 'voce' ? eventos : [];
    $('#log').innerHTML = ev.length ? ev.map(e => `<li><time>${e.h}</time> ${e.t}</li>`).join('') : `<li>${fonte === 'voce' ? 'Nenhuma falha ou pico até agora.' : 'No site definitivo, as quedas registradas no Zabbix apareceriam aqui.'}</li>`;
    $('#enviar').href = whats(relatorio());
    desenharGrafico();
  }
  area.onpointermove = e => { const b = area.getBoundingClientRect(); cursor = Math.max(0, Math.min(MAX - 1, Math.round((e.clientX - b.left - X0) / (b.width - X0 - 6) * (MAX - 1)))); desenharGrafico(); };
  area.onpointerleave = area.onblur = () => { cursor = null; desenharGrafico(); };
  area.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); cursor = Math.max(MAX - dados[fonte][sel].length, Math.min(MAX - 1, (cursor ?? MAX) + d)); desenharGrafico(); };

  function anotar(i, v) {
    const s = dados.voce[i], ok = oks(s.slice(-11, -1)), t = [];
    if (v === null && !falhou[i]) t.push(`${DESTINOS[i].nome} parou de responder`);
    if (v !== null && falhou[i]) t.push(`${DESTINOS[i].nome} voltou a responder`);
    falhou[i] = v === null;
    if (v !== null && ok.length >= 5 && v > mediana(ok) * 3 && v > 100) t.push(`Pico de ${Math.round(v)} ms até ${DESTINOS[i].nome}`);
    const h = new Date().toLocaleTimeString('pt-BR');
    t.forEach(x => eventos.unshift({ h, t: x })); eventos.length = Math.min(eventos.length, 6);
  }

  // O relatório usa sempre a medição real, nunca os números de exemplo.
  function relatorio() {
    const l = DESTINOS.map((d, i) => { const r = resumo(dados.voce[i]); return `${d.nome}: ${r.ping === null ? 'sem resposta' : `${n(r.ping)} ms`}, variação ${n(r.variacao)} ms, falhas ${n(r.perda)}%`; });
    return `Monitor de ping NetMax, ${new Date().toLocaleString('pt-BR')}\n${minhaRede ? `IP: ${minhaRede.ip}\n` : ''}${l.join('\n')}`;
  }
  $('#copiar').onclick = async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(relatorio()); b.textContent = 'Copiado'; } catch { b.textContent = 'Não foi possível copiar'; }
    setTimeout(() => { b.textContent = 'Copiar resultado'; }, 2000);
  };

  // IP e ponto de saída, vindos da Cloudflare. Os blocos são os da NetMax.
  const daNetmax = ip => /^168\.0\.11[6-9]\./.test(ip) || /^2804:2ce8:/i.test(ip);
  const CIDADES = { GRU: 'São Paulo', CWB: 'Curitiba', GIG: 'Rio de Janeiro', VCP: 'Campinas', POA: 'Porto Alegre', FLN: 'Florianópolis', BSB: 'Brasília', CNF: 'Belo Horizonte', JOI: 'Joinville' };
  async function descobrirRede() {
    try {
      const t = await (await fetch('https://www.cloudflare.com/cdn-cgi/trace', { cache: 'no-store', credentials: 'omit' })).text();
      const c = Object.fromEntries(t.trim().split('\n').map(l => { const k = l.indexOf('='); return [l.slice(0, k), l.slice(k + 1)]; }));
      minhaRede = { ip: c.ip, colo: c.colo };
    } catch { minhaRede = null; }
    const itens = minhaRede ? [['Provedor', daNetmax(minhaRede.ip) ? 'Você está na rede NetMax' : 'Você está em outra rede'], ['Seu IP', minhaRede.ip], ['Tipo', minhaRede.ip.includes(':') ? 'IPv6' : 'IPv4'], ['Cloudflare mais próxima', CIDADES[minhaRede.colo] || minhaRede.colo]] : [['Provedor', 'Não foi possível identificar']];
    $('#rede').replaceChildren(...itens.map(([k, v]) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; d.append(a, b); return d; }));
  }

  const TEXTOS = {
    voce: ['Medição real, feita agora do seu aparelho até cada destino.', 'O navegador não faz o ping comum (ICMP). Aqui medimos a ida e volta de um pedido HTTPS, que costuma dar alguns milissegundos a mais, e o seu Wi-Fi também entra na conta. Em Xbox, PlayStation e EA, a medição vai até o site da marca, não até o servidor da partida. O seu IP é consultado na Cloudflare, e esta página não guarda nada.'],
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
  const pausar = v => { pausado = v; if (!v) inicio = Date.now(); $('#pausa').textContent = v ? 'Continuar' : 'Pausar'; desenhar(); };
  $('#pausa').onclick = () => pausar(!pausado);
  const cheia = $('#cheia');
  if (!document.documentElement.requestFullscreen) cheia.hidden = true;
  cheia.onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('.monitor').requestFullscreen();
  document.addEventListener('fullscreenchange', () => { cheia.textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; desenharGrafico(); });

  async function ciclo() {
    const ini = Date.now();
    if (!document.hidden && !pausado) {
      if (fonte === 'rede') dados.rede.forEach((s, i) => guardar(s, simular(i)));
      else {
        // Duas filas, para as medições quase não disputarem a conexão entre si.
        const fila = [...DESTINOS.keys()];
        await Promise.all([0, 1].map(async () => {
          while (fila.length) { const i = fila.shift(), v = await medir(DESTINOS[i].url); if (document.hidden) continue; guardar(dados.voce[i], v); anotar(i, v); }
        }));
      }
      // Para sozinho depois de 15 minutos, menos em tela cheia (TV na parede).
      if (Date.now() - inicio > PARAR_APOS && !document.fullscreenElement) pausar(true);
      desenhar();
    }
    const poucas = fonte === 'voce' && dados.voce[0].length < 12;
    setTimeout(ciclo, poucas ? 150 : Math.max(200, INTERVALO - (Date.now() - ini)));
  }
  addEventListener('resize', desenharGrafico);
  trocar('voce'); descobrirRede(); ciclo();
})();
