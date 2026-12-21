// Partes usadas nas duas páginas: links do WhatsApp e menu do celular.
window.whats = t => `https://wa.me/5543999149922?text=${encodeURIComponent(t)}`;
document.querySelectorAll('[data-wa]').forEach(a => { a.href = whats(a.dataset.wa); });
(() => {
  const menu = document.querySelector('#menu'), btn = document.querySelector('.menu-btn');
  const abrir = v => { menu.classList.toggle('aberto', v); btn.setAttribute('aria-expanded', v); btn.textContent = v ? 'Fechar' : 'Menu'; };
  btn.onclick = () => abrir(!menu.classList.contains('aberto'));
  menu.onclick = e => { if (e.target.closest('a')) abrir(false); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('aberto')) { abrir(false); btn.focus(); } });
})();
