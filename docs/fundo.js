// Fundo animado: um desenho para cada seção que vende, e nunca atrás de texto.
// A peça é o quadradinho da marca. Onde há texto ou botão o quadrado encolhe até sumir.
import { aceso } from './icones.js';
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lim = (x) => Math.min(1, Math.max(0, x)), sorte = (n) => { const x = Math.sin(n * 91.7) * 4375.5; return x - Math.floor(x); };

// cada desenho devolve o tamanho do quadrado (0 a 1) na coluna x, linha y, no segundo t
const DESENHO = {
  // capa: ondas que atravessam na diagonal, mais fortes à direita e embaixo
  onda: (x, y, t, g) => lim(Math.sin(x * 0.3 - y * 0.42 - t * 1.1) * 0.75 + Math.sin(x * 0.11 + y * 0.2 + t * 0.6) * 0.55) * lim((g.cols < 40 ? 0.85 : 0.4) + x / g.cols * 0.7),
  // aluguel: mensalidades caindo sem parar, uma por coluna
  chuva: (x, y, t, g) => { const s = sorte(x + 1), f = (y / g.lins - t * (0.1 + s * 0.13) - s * 7) % 1, d = f < 0 ? f + 1 : f; return x % 2 ? 0 : lim((d - (g.cols < 40 ? 0.1 : 0.3)) / 0.7) ** 1.3; },
  // ramos: o ícone da vez desfila em colunas que sobem e descem; ao trocar, entra varrendo da esquerda
  desfile: (x, y, t, g) => { const c = Math.floor(x / 15), v = Math.floor(y + (c % 2 ? -1 : 1) * t * 2.6 + c * 7), k = lim((t - g.t0) * 1.6 - x / g.cols); return k && aceso(g.ico, x % 15 - 2, ((v % 16) + 16) % 16 - 2) ? k : 0; },
  // loja: sacolas inteiras desfilando na borda de cima e na de baixo, uma para cada lado
  marcha: (x, y, t, g) => { const b = y > g.lins / 2, l = b ? g.lins - 12 : 1, p = Math.floor(x + (b ? 1 : -1) * t * 9) % 20; return aceso(g.ico, (p + 20) % 20 - 4, y - l) ? 1 : 0; },
  // preços: cifrões girando como moeda
  moeda: (x, y, t) => { const c = Math.floor(x / 15), l = Math.floor(y / 16), f = Math.cos(t * 1.5 + c * 1.1 + l * 0.8); return Math.abs(f) > 0.12 && aceso('cifrao', Math.round((x % 15 - 7) / f) + 5, y % 16 - 2) ? 1 : 0; },
  // sistema: pedidos correndo em esteiras
  esteira: (x, y, t) => { const l = Math.floor(y / 5), p = (x - t * (3 + sorte(l + 2) * 5) * (l % 2 ? 1 : -1) + sorte(l) * 40) % 14; return y % 5 < 3 && (p < 0 ? p + 14 : p) < 8 ? 0.95 : 0; },
  // agente: três pontinhos de quem está digitando
  digita: (x, y, t) => { const i = Math.floor(x % 12 / 3), l = Math.floor(y / 9), s = Math.sin(t * 4.5 - i * 0.9 + l * 1.7); return i < 3 && x % 3 < 2 && Math.abs(y % 9 - 4 + (s > 0.3 ? 2 : 0)) < 1 ? 1 : 0; },
  // o que não cabe em caixa: blocos caindo para encaixar
  cai: (x, y, t) => { const c = Math.floor(x / 4), d = (y - t * (2 + sorte(c + 5) * 5) + sorte(c) * 60) % 20, e = d < 0 ? d + 20 : d; return x % 4 < 3 && e < 3 + 3 * Math.floor(sorte(c + 9) * 3) && e % 4 < 3 ? 0.95 : 0; },
  // chamada final: anéis quadrados que saem do botão
  anel: (x, y, t, g) => { const d = Math.max(Math.abs(x - g.ax), Math.abs(y - g.ay)); return lim(Math.sin(d * 0.62 - t * 2.2)) ** 2 * lim(1.2 - d / Math.max(g.cols, g.lins)); },
};

let parado = calmo; const cenas = [];
export const liga = (sec, qual, cor, fora, alvo, cel, mini = 9) => {
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'); cv.className = 'fundo'; cv.setAttribute('aria-hidden', 'true'); sec.classList.add('com-fundo'); sec.prepend(cv);
  const g = { cols: 0, lins: 0, ax: 0, ay: 0, ico: sec.dataset.ico, t0: 2 }; let C = 26, livre = new Float32Array(0), t = 3, ult = 0, vista = false, velha = true, marcada = 0, rato = null, tom = '', conta = 0, pedido = 0;
  // mede uma vez por quadro e só perto da tela: medir as doze seções na abertura travava celular simples
  const pede = () => { velha = true; if (perto) marcada ||= requestAnimationFrame(() => { marcada = 0; if (velha) mede(); }); };
  let perto = false; const mede = () => {
    velha = false;
    const q = sec.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(q.width), H = Math.round(q.height); C = cel ? (W < 700 ? mini : cel) : W < 700 ? 17 : 26;
    if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); g.cols = Math.ceil(W / C); g.lins = Math.ceil(H / C);
    const rs = [...sec.querySelectorAll(fora)].map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.left - q.left, r.top - q.top, r.right - q.left, r.bottom - q.top]);
    const a = (alvo ? sec.querySelector(alvo) : sec).getBoundingClientRect(); g.ax = (a.left + a.width / 2 - q.left) / C; g.ay = (a.top + a.height / 2 - q.top) / C;
    livre = new Float32Array(g.cols * g.lins);
    for (let y = 0; y < g.lins; y++) for (let x = 0; x < g.cols; x++) {
      const px = (x + 0.5) * C, py = (y + 0.5) * C; let d = 1e9;
      for (const r of rs) d = Math.min(d, Math.hypot(Math.max(r[0] - px, 0, px - r[2]), Math.max(r[1] - py, 0, py - r[3])));
      livre[y * g.cols + x] = lim((d - C * 0.75) / (C * (W < 700 ? 1 : 2.2))); // menos de 3/4 de célula do texto: nada
    }
    tom = ''; pinta();
  };
  const pinta = () => {
    if (!tom || conta++ % 20 === 0) tom = getComputedStyle(sec).getPropertyValue(cor).trim();
    if (sec.dataset.ico !== g.ico) { g.ico = sec.dataset.ico; g.t0 = calmo || parado ? t - 9 : t; }
    cx.clearRect(0, 0, cv.width, cv.height); cx.fillStyle = tom;
    for (let y = 0; y < g.lins; y++) for (let x = 0; x < g.cols; x++) {
      const f = livre[y * g.cols + x]; if (!f) continue;
      let s = DESENHO[qual](x, y, t, g); if (rato) s = Math.max(s, lim(1.25 - Math.hypot(x + 0.5 - rato[0] / C, y + 0.5 - rato[1] / C) / 4));
      s = Math.round(s * f * C * 0.86); if (s > 1) cx.fillRect(Math.round(x * C + (C - s) / 2), Math.round(y * C + (C - s) / 2), s, s);
    }
  };
  // 30 quadros por segundo bastam, e só com a seção na tela
  const roda = (n) => { pedido = 0; if (parado || !vista || document.hidden) return; if (n - ult > 30) { t += Math.min(0.1, (n - ult) / 1000); ult = n; pinta(); } pedido = requestAnimationFrame(roda); };
  const anda = () => { if (!pedido && !parado && vista && !document.hidden) { ult = performance.now(); pedido = requestAnimationFrame(roda); } };
  new IntersectionObserver(([e]) => { vista = e.isIntersecting; anda(); }).observe(sec); document.addEventListener('visibilitychange', anda);
  new IntersectionObserver(([e]) => { perto = e.isIntersecting; if (perto && velha) pede(); }, { rootMargin: '500px' }).observe(sec);
  const ro = new ResizeObserver(pede); ro.observe(sec); for (const e of sec.querySelectorAll(fora)) ro.observe(e);
  if (matchMedia('(hover:hover)').matches) { sec.addEventListener('pointermove', (e) => { const q = sec.getBoundingClientRect(); rato = [e.clientX - q.left, e.clientY - q.top]; }, { passive: true }); sec.addEventListener('pointerleave', () => { rato = null; }); }
  document.addEventListener('ico', () => { if (parado && !velha) pinta(); });
  document.fonts.ready.then(pede); cenas.push(anda);
};
const q = (s) => document.querySelector(s);
if (q('.hero')) { // a página de venda; painel e proposta ligam as próprias cenas
liga(q('.hero'), 'onda', '--az', 'h1,.dica,.sub,.acoes,.pe', '.palco');
liga(q('.azul'), 'chuva', '--am', '.g>div:first-child,.calc', '.calc');
liga(q('.fim'), 'anel', '--az', '.lt,p,.bt,.calma', '.bt');
const PN = '.pn>div,.pn>div>*';
[['onda', '--az'], ['marcha', '--az', 4, 2], ['esteira', '--am'], ['anel', '--az'], ['digita', '--az'], ['cai', '--az']].forEach(([d, c, k = 11, m = 9], i) => liga(document.querySelectorAll('.pn')[i], d, c, PN, '.cena', k, m));
liga(q('#ramos'), 'desfile', '--az', 'h2,.chips button,.pecas,.comeco>*,.bt', '', 14, 4);
liga(q('#precos'), 'moeda', '--az', 'h2,.cab p,.esc500,.tab,.inc,.mont', '', 13, 4);
liga(q('#programas'), 'esteira', '--am', 'h2,.cab p,.progs-g,.bt', '', 12, 6);
liga(q('.eu-f'), 'anel', '--az', '.nada', '', 22, 15);
}

// botão de pausa: vale para qualquer [data-fundo], inclusive os que a tela cria depois
export const rotulo = () => (parado ? 'Ligar animação' : 'Pausar animação');
if (!calmo) {
  for (const b of document.querySelectorAll('[data-fundo]')) b.hidden = false;
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-fundo]')) return; parado = !parado; document.documentElement.classList.toggle('parado', parado); for (const x of document.querySelectorAll('[data-fundo]')) x.textContent = rotulo(); cenas.forEach((f) => f()); });
}
