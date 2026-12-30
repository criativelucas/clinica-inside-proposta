// A rolagem é a câmera. Cada objeto aparece fechado ("por fora") e abre ("por dentro"); depois a câmera chega perto.
import { criarCamera, simboloSVG, PASSA } from './camera.js?v=2';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], raiz = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, rampa = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, pico = t => Math.sin(clamp(t) * Math.PI);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- palavras: cada uma abre do meio para as pontas
for (const e of $$('.fala h1,.fala h2,.fora,.dentro,.sinal')) { let i = 0; const parte = n => { for (const f of [...n.childNodes]) if (f.nodeType === 3) f.replaceWith(...f.data.split(/(\s+)/).filter(Boolean).map(p => { if (!p.trim()) return ' '; const s = document.createElement('span'); s.className = 'pal'; s.style.setProperty('--i', i++); s.textContent = p; return s; })); else parte(f); }; parte(e); }
for (const f of $$('.fala')) f.querySelectorAll(':scope>p,:scope>.botao,:scope>small,:scope>address,li').forEach((e, i) => { e.classList.add('surge'); e.style.setProperty('--i', i); });
const falas = $$('.fala').map(e => ({ e, de: +e.dataset.de, ate: +e.dataset.ate }));

// ---------- os planos. f: centro do objeto na foto, larg: largura dele, raio: metade da altura (em alturas de foto)
const PLANOS = [
  { img: 'seda', tom: 0 }, { img: 'fruta-0', tom: 1 }, { img: 'fruta-1', tom: 1 }, { img: 'fruta-2', tom: 2 },
  { img: 'concha-0', tom: 3 }, { img: 'concha-1', tom: 3 }, { img: 'concha-2', tom: 4 },
  { img: 'orquidea-0', tom: 5 }, { img: 'orquidea-1', tom: 5 }, { img: 'orquidea-2', tom: 6 },
  { img: 'lanterna-0', tom: 7 }, { img: 'lanterna-1', tom: 7 }, { img: 'lanterna-2', tom: 8 },
  { img: 'marmore-0', tom: 9 }, { img: 'marmore-1', tom: 9 }, { img: 'parede', tom: 10 },
];
// uma tomada de câmera vale para o par fechado/aberto. g: giro (y, x, z) e aproximação, do começo ao fim
const TOMADAS = [
  { t: [0, 1.8], g: [[0, 0, 0, 1.04], [.12, -.05, .05, 1.4]], foco: .5 },
  { t: [.9, 4.1], g: [[-.34, .30, -.75, .80], [.12, -.05, .10, 1.24]], f: [.5, .493], S: 1.12, larg: .60, raio: .31 },
  { t: [3.7, 5.3], g: [[.30, .12, .10, 1.42], [-.18, -.06, -.05, 1.06]], foco: .70, perto: 1 },
  { t: [4.9, 7.4], g: [[.52, -.12, 0, 1.22], [-.24, .05, 0, 1.0]], f: [.5, .514], S: 1.02, larg: .84, raio: .305 },
  { t: [7.0, 8.8], g: [[-.30, .06, -.08, 1.30], [.20, 0, .04, 1.05]], foco: .74, perto: 1 },
  { t: [8.3, 10.9], g: [[.28, .24, .30, 1.34], [-.16, -.05, -.05, .98]], f: [.5, .47], S: 1.02, larg: 1.0, raio: .40 },
  { t: [10.5, 12.3], g: [[-.24, .10, .10, 1.38], [.18, -.05, -.05, 1.08]], foco: .62, perto: 1 },
  { t: [11.7, 14.4], g: [[-.22, -.40, .14, 1.36], [.12, .04, -.03, 1.02]], f: [.5, .507], S: 1.24, larg: .60, raio: .285 },
  { t: [14.0, 15.8], g: [[.26, -.10, -.10, 1.40], [-.18, .06, .05, 1.08]], foco: .68, perto: 1 },
  { t: [15.3, 19.8], g: [[.44, .16, .05, 1.75], [-.20, -.02, 0, 1.06]], f: [.5, .64], f1: [.5, .53], S: 1.06, larg: .52, raio: .5 },
  { t: [22.8, 25], g: [[.10, .05, 0, 1.16], [0, 0, 0, 1.03]], foco: .5 },
];
// passagens: meio, meia duração, jeito
const CORTES = [[1.28, .46, 'petalas'], [2.72, .30, 'fenda'], [3.86, .16, 'mergulho'], [5.10, .20, 'foco'], [6.20, .30, 'tampa'], [7.24, .16, 'giro'], [8.56, .26, 'seda'], [9.64, .34, 'floresce'], [10.74, .16, 'mergulho'], [12.02, .20, 'tombo'], [13.12, .34, 'luz'], [14.20, .16, 'giro'], [15.54, .26, 'apaga'], [17.25, .66, 'veios'], [23.24, .40, 'petalas']];
const FIM = 24.7, PASSO = .8, ACENDE = [.8, 3, 5.2, 8.6, 12.1, 15.6, 19.6, 23], PISCA = [0, .75, .1, .9, .25, 1], pisca = t => t > .5 ? 1 : PISCA[Math.min(5, Math.floor(t * 12))];

const filme = $('#filme'), tela = $('#filme .tela'), equipe = $('#equipe'), fotos = $$('#equipe img'), anel = $('#anel'); $('#simbolo').innerHTML = simboloSVG(); const petalas = $$('#simbolo path'); filme.style.height = `${(FIM * PASSO + 1) * 100}vh`;
let W = 1, H = 1, emPe = false, cam = null, topo = 0, curso = 1, larguraFoto = 1;
function medidas() {
  W = tela.clientWidth; H = tela.clientHeight; emPe = W <= H; const asp = W / H; topo = filme.offsetTop; curso = filme.offsetHeight - H; larguraFoto = fotos[0].offsetWidth;
  for (const q of TOMADAS) { if (q.S) { q.c = emPe ? [asp / 2, .33] : [asp * .72, .5]; q.tam = emPe ? Math.min(q.S, .76 * asp / q.larg) : Math.min(q.S * Math.min(1, asp / 1.5), .56 * asp / q.larg); } else if (emPe && q.perto) { q.c = [asp / 2, .34]; q.tam = .74; } else { q.c = [asp / 2, .5]; q.tam = Math.max(1, asp / 1.7917) * 1.10; } q.lado = emPe ? 2 : -1; }
  TOMADAS[10].lado = 0; cam?.mede();
}
const mao = { x: 0, y: 0, vx: 0, vy: 0 }; if (!calmo) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mao.x = e.clientX / innerWidth - .5; mao.y = e.clientY / innerHeight - .5; } }, { passive: true });
const est = { T: 0, t: 0, obj: .3, ap: 0, tipo: 0, borra: [0, 0, 0, 0], sim: [0, 0, .3, 0], sim2: [0, 0, 1, 0], mao: [0, 0], a: null, b: null }; let nasce = 0, vel = 0;

function camera(p, s) {
  const q = TOMADAS[p.tom], u = calmo ? 1 : clamp((s - q.t[0]) / (q.t[1] - q.t[0])), k = u * (2 - u) * .45 + u * .55, v = calmo ? 0 : 1, T = est.T, f = q.f ?? [emPe ? q.foco : .5, .5], f1 = q.f1 ?? f;
  return { img: p.img, c: [...q.c], f: [mix(f[0], f1[0], k), mix(f[1], f1[1], k), q.tam, 0], lado: q.lado, luz: 1, foco: 0, raio: (q.raio || .3) * q.tam, g: q.g[0].map((d, i) => mix(d, q.g[1][i], k) + v * [.022 * Math.sin(T * .8) + mao.vx * .30, .016 * Math.sin(T * 1.1 + 1) + mao.vy * .22, .008 * Math.sin(T * .6 + 2), .012 * Math.sin(T * .5)][i]) };
}
function quadro(s, dt) {
  const asp = W / H; est.T += calmo ? 0 : dt; mao.vx += (mao.x - mao.vx) * Math.min(1, dt * 4); mao.vy += (mao.y - mao.vy) * Math.min(1, dt * 4); est.mao[0] = mao.vx; est.mao[1] = mao.vy; nasce = calmo ? 1 : Math.min(1, nasce + dt / 2.1);
  let i = 0; while (i < CORTES.length && s > CORTES[i][0] + (calmo ? 0 : CORTES[i][1])) i++;
  const corte = CORTES[i], t = !calmo && corte ? clamp((s - corte[0] + corte[1]) / (2 * corte[1])) : 0, passa = t > 0 && t < 1, a = camera(PLANOS[i], s), b = passa ? camera(PLANOS[i + 1], s) : null, m = pico(t), k = rampa(t, 0, 1);
  est.a = a; est.b = b; est.t = t; est.tipo = 0; est.borra = [0, 0, Math.min(.22, Math.abs(vel) * .05), 0]; est.obj = a.raio * a.g[3];
  if (passa) { const jeito = corte[2]; est.tipo = PASSA[jeito] ?? PASSA.corte;
    if (jeito === 'mergulho') { a.g[3] *= Math.exp(t * 1.9); b.g[3] *= mix(.62, 1, k); est.borra[2] = .5 * m; }
    if (jeito === 'foco') { a.foco = rampa(t, 0, .6); b.foco = 1 - rampa(t, .4, 1); }
    if (jeito === 'giro') { a.g[0] += 1.0 * t * t; b.g[0] -= .8 * (1 - k); est.borra = [.55 * m, 0, 0, 0]; }
    if (jeito === 'tombo') { a.c[1] -= .9 * t * t; b.c[1] += .8 * (1 - k); est.borra = [0, .5 * m, 0, 0]; }
    if (jeito === 'apaga') { a.luz = 1 - rampa(t, .05, .48); b.luz = rampa(t, .52, 1); }
    if (jeito === 'luz') est.ap = pisca(t);
  }
  // o símbolo: nasce na abertura, a câmera passa por dentro dele, e no fim ele fica gravado na parede
  est.sim[3] = 0;
  if (s < 1.8) { const v = rampa(s, .35, 1.75), raio = (emPe ? .38 * asp : .31) * Math.exp(v * 2.9); est.sim = [emPe ? asp / 2 : asp * .715, emPe ? .33 : .5, raio, 1 - rampa(s, 1.2, 1.55)]; est.sim2 = [v * .22, est.T * .035 + v * .7, nasce, 0]; if (est.tipo === PASSA.petalas) est.ap = raio * (.31 + v * .22) * rampa(s, .82, 1.06) * (1 + 3 * rampa(s, 1.3, 1.74)); if (calmo) est.sim[3] = +(s < 1.28); }
  else if (s > 22.7) { const n = calmo ? 1 : rampa(s, 23.3, 23.95), raio = emPe ? .30 * asp : .235; est.sim = [emPe ? asp / 2 : asp * .715, emPe ? .32 : .5, raio, n]; est.sim2 = [0, est.T * .02 + (1 - n) * .5, n, 1]; if (est.tipo === PASSA.petalas) est.ap = .02 + 5.2 * t * t * t + .5 * t; }
  // a luz sai do mármore e vai para a equipe
  if (i === 14) est.a.luz = 1 - rampa(s, 19.3, 19.62) * .97;
  cam.desenha(est);
}
const gira = s => rampa(s, 20.72, 21.06) + rampa(s, 21.72, 22.06); let ultimo = -9;
function palco(s) {
  for (const f of falas) { const on = s >= f.de && s < f.ate; if (f.on !== on) { f.on = on; f.e.classList.toggle('on', on); } }
  const n = ACENDE.filter(v => s >= v).length; if (n !== ultimo) { ultimo = n; petalas.forEach((p, k) => p.classList.toggle('on', k < n)); }
  raiz.classList.toggle('claro', s > 23.34 && !raiz.classList.contains('simples'));
  const ver = s > 19.6 && s < 23.2; equipe.style.visibility = ver ? 'visible' : 'hidden'; if (ver) equipe.style.opacity = (rampa(s, 19.6, 20) * (1 - rampa(s, 22.78, 23.1))).toFixed(3);
  if (ver) { const pos = gira(s), entra = rampa(s, 19.62, 20.15), sai = rampa(s, 22.78, 23.1), larg = larguraFoto;
    fotos.forEach((e, k) => { const d = k - pos, longe = Math.min(1, Math.abs(d)), foi = clamp(1 + d), x = emPe ? W / 2 + d * W * .78 : W * .66 + d * W * (d < 0 ? .10 : .245), esc = (1 - .13 * longe) * mix(1.12, 1, entra) * (1 + sai * .1); e.style.transform = `translate(${(x - larg / 2 + mao.vx * -26 * (1 - longe * .6)).toFixed(1)}px,${((1 - entra) * 40).toFixed(1)}px) scale(${esc.toFixed(4)})`; e.style.transformOrigin = '50% 100%'; e.style.filter = `brightness(${(mix(1, .34, longe) * mix(.2, 1, entra)).toFixed(3)})`; e.style.opacity = (entra * foi).toFixed(3); e.style.zIndex = 10 - Math.round(longe * 5); }); }
  const g = s > 23.4; anel.style.visibility = g ? 'visible' : 'hidden'; if (g) { const [x, y, r] = est.sim, lado = r * H * 1.36 / 84 * 200, n = rampa(s, 23.6, 24.15); anel.style.opacity = n; anel.style.transform = `translate(${x * H - 50}px,${y * H - 50}px) rotate(${(est.T * 4 + (1 - n) * -50).toFixed(2)}deg) scale(${(lado / 100 * mix(.86, 1, n)).toFixed(4)})`; }
}

// ---------- o laço
let antes = performance.now(), S = 0, forcado = null, vivo = false;
function laco(agora) {
  const ms = agora - antes, dt = clamp(ms / 1000, 0, .05); antes = agora; const alvo = forcado ?? clamp((scrollY - topo) / curso) * FIM, novo = calmo || forcado !== null ? alvo : S + (alvo - S) * (1 - Math.exp(-dt * 8)); vel += ((novo - S) / Math.max(dt, .004) - vel) * .3; S = novo;
  if (vivo && scrollY < topo + filme.offsetHeight) { quadro(S, dt); palco(S); if (ms < 200) cam.ritmo(ms); }
  requestAnimationFrame(laco);
}
const simples = m => { console.warn('Página simples:', m); raiz.classList.add('simples'); };
$('#cena').addEventListener('webglcontextlost', e => { e.preventDefault(); vivo = false; simples('contexto gráfico perdido'); });
medidas(); addEventListener('resize', () => { if (Math.abs(tela.clientWidth - W) > 1 || Math.abs(tela.clientHeight - H) > 1) medidas(); });
criarCamera($('#cena'), PLANOS.map(p => p.img)).then(async c => { cam = c; medidas(); await c.primeira; vivo = true; for (const f of fotos) f.decode?.().catch(() => {}); }).catch(e => simples(e.message));
requestAnimationFrame(laco);

// ---------- proposta: os botões ainda não levam a lugar nenhum
let some = 0; for (const b of $$('[data-agenda]')) b.addEventListener('click', () => { const a = $('#aviso'); a.textContent = 'No site final, este botão abre o WhatsApp da clínica.'; a.classList.add('on'); clearTimeout(some); some = setTimeout(() => a.classList.remove('on'), 3200); });
window.__inside = { set em(v) { forcado = v; }, get em() { return S; }, FIM, vai: v => scrollTo(0, topo + v / FIM * curso), pronto: () => vivo, nasce: () => { nasce = 1; } };
