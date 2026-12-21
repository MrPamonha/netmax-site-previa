(() => {
  'use strict';
  const $ = s => document.querySelector(s), form = $('#form');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Escolha de velocidade no topo
  let mega = 1000, quadro = 0;
  function contar(para) {
    cancelAnimationFrame(quadro);
    const el = $('#h-mega'), de = +el.textContent, ini = performance.now();
    if (calmo) { el.textContent = para; return; }
    const passo = t => { const p = Math.min((t - ini) / 350, 1), e = 1 - (1 - p) ** 3; el.textContent = Math.round(de + (para - de) * e); if (p < 1) quadro = requestAnimationFrame(passo); };
    quadro = requestAnimationFrame(passo);
  }
  function escolher(r) {
    mega = +r.value; contar(mega);
    $('#h-preco').textContent = r.dataset.preco; $('#h-diz').textContent = r.dataset.diz;
    $('#h-min').textContent = Math.round(100 * 8000 / mega / 60); // 100 GB na velocidade cheia do plano
    const a = $('#h-assinar'); a.textContent = `Quero ${mega} mega`; a.dataset.plano = `${r.dataset.nome} ${mega} mega`;
  }
  document.querySelectorAll('[name=v]').forEach(r => { r.onchange = () => escolher(r); if (r.checked && r.value !== '1000') escolher(r); });

  // Botões de plano levam ao formulário com o plano já escolhido
  document.querySelectorAll('[data-plano]').forEach(a => a.addEventListener('click', () => { form.plano.value = a.dataset.plano; }));
  form.onsubmit = e => {
    e.preventDefault();
    const d = new FormData(form);
    location.href = whats(`Olá! Quero assinar a internet da NetMax.\nPlano: ${d.get('plano')}\nNome: ${d.get('nome')}\nEndereço: ${d.get('rua')}, ${d.get('bairro')}`);
  };

  // Controle da NetMax TV
  $('.controle').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    document.querySelectorAll('.controle button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#tv-nome').textContent = b.textContent; $('#tv-diz').textContent = b.dataset.diz;
  };

  // Feixe de fibra óptica: a luz corre mais rápido nos planos maiores
  const cv = $('#fibra'), cx = cv.getContext('2d');
  let W = 0, H = 0, fios = [], fundo = null, naTela = true, ant = 0;
  const azar = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const ponto = (f, t) => { const u = 1 - t; return [0, 1].map(k => u * u * u * f.p[0][k] + 3 * u * u * t * f.p[1][k] + 3 * u * t * t * f.p[2][k] + t * t * t * f.p[3][k]); };
  function montar() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = W < 500 ? 70 : 120, lado = Math.min(W, H * 1.4);
    fios = Array.from({ length: n }, (_, i) => {
      const a = (i + azar()) / n, ang = -Math.PI * (.52 + .5 * a), r = lado * (.42 + .52 * azar());
      const base = [W * 1.02, H * 1.05], meio = [W * .74 + (a - .5) * 26, H * .74 + (a - .5) * 30];
      return { p: [base, [W * .86, H * .9], meio, [meio[0] + Math.cos(ang) * r, meio[1] + Math.sin(ang) * r * .82]], t: azar() * 1.4, v: .7 + azar() * .6, b: .35 + azar() * .65, f: azar() * 6.28 };
    });
    fundo = document.createElement('canvas'); fundo.width = cv.width; fundo.height = cv.height;
    const g = fundo.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineWidth = 1;
    for (const f of fios) { g.strokeStyle = `rgba(253,200,0,${.1 + f.b * .16})`; g.beginPath(); g.moveTo(...f.p[0]); g.bezierCurveTo(...f.p[1], ...f.p[2], ...f.p[3]); g.stroke(); }
    pintar(0);
  }
  function pintar(dt) {
    cx.clearRect(0, 0, W, H); cx.drawImage(fundo, 0, 0, W, H); cx.lineCap = 'round';
    for (const f of fios) {
      f.t += dt * f.v * mega / 1300; if (f.t > 1.35) f.t = 0;
      if (f.t < 1) {
        for (let k = 0; k < 5; k++) {
          const a = f.t - k * .022, b = a - .022; if (b < 0) break;
          cx.strokeStyle = k ? `rgba(253,200,0,${.9 - k * .18})` : '#fff6cf'; cx.lineWidth = 2.4 - k * .3;
          cx.beginPath(); cx.moveTo(...ponto(f, a)); cx.lineTo(...ponto(f, b)); cx.stroke();
        }
      }
      // A ponta acende quando a luz chega
      const brilho = f.t >= .97 ? Math.max(0, 1 - (f.t - .97) / .38) : 0, [x, y] = f.p[3], q = 1.3 + f.b * 1.3;
      if (brilho) { cx.fillStyle = `rgba(253,200,0,${brilho * .22})`; cx.beginPath(); cx.arc(x, y, q * 5, 0, 7); cx.fill(); }
      cx.fillStyle = brilho > .4 ? '#fff6cf' : `rgba(253,200,0,${.55 + f.b * .4})`; cx.beginPath(); cx.arc(x, y, q + brilho * 1.2, 0, 7); cx.fill();
    }
  }
  const rodar = t => { const dt = Math.min((t - ant) / 1000, .05); ant = t; if (naTela && W) pintar(dt); requestAnimationFrame(rodar); };
  new ResizeObserver(montar).observe(cv);
  new IntersectionObserver(l => { naTela = l[0].isIntersecting; }).observe(cv);
  if (!calmo) requestAnimationFrame(rodar);

  // Ping de amostra: só mede enquanto a chamada está na tela
  const serie = []; let ver = false, ativo = false;
  async function amostra() {
    if (!ver || document.hidden) { ativo = false; return; }
    ativo = true;
    serie.push(await Medidor.medir('https://www.cloudflare.com/cdn-cgi/trace')); if (serie.length > 16) serie.shift();
    const m = Medidor.mediana(serie.slice(-6).filter(v => v !== null));
    $('#t-ms').textContent = m === null ? '--' : Math.round(m);
    $('#t-linha').innerHTML = Medidor.mini(serie, 320, 80, 3, 16);
    setTimeout(amostra, serie.length < 16 ? 250 : 2000);
  }
  const ligar = () => { if (ver && !ativo && !document.hidden) amostra(); };
  new IntersectionObserver(l => { ver = l[0].isIntersecting; ligar(); }).observe($('#chamada'));
  document.addEventListener('visibilitychange', ligar);
})();
