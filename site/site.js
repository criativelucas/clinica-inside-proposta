// Versão tradicional: rolagem normal. A flor troca o que tem dentro; cada painel abre o objeto quando recebe atenção.
import { criarCamera, simboloSVG, petalaD, PASSA } from '../camera.js?v=2';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, suave = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, estreito = matchMedia('(max-width:899px)'), mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;
$('#simbolo').innerHTML = simboloSVG(); $('.gravado').innerHTML = simboloSVG();

// ---------- títulos: as palavras abrem do meio quando chegam na tela
for (const e of $$('h1,h2')) { let i = 0; const parte = n => { for (const f of [...n.childNodes]) if (f.nodeType === 3) f.replaceWith(...f.data.split(/(\s+)/).filter(Boolean).map(p => { if (!p.trim()) return ' '; const s = document.createElement('span'); s.className = 'pal'; s.style.setProperty('--i', i++); s.textContent = p; return s; })); else parte(f); }; parte(e); }
const viu = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add('visto'); viu.unobserve(x.target); } }), { threshold: .35 }); $$('h1,h2').forEach(e => viu.observe(e));

// ---------- a flor do início: 8 pétalas são janelas; elas fecham e abrem com outro interior
const DENTRO = ['seda', 'fruta-2', 'orquidea-2', 'lanterna-2'], CENTRO = { seda: .44, 'fruta-2': .60, 'orquidea-2': .44, 'lanterna-2': .52 }; // que parte de cada foto fica no meio da flor
$('#flor').innerHTML = `<svg viewBox="-120 -120 240 240"><defs><linearGradient id="ouro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9cd97"/><stop offset=".5" stop-color="#a97f42"/><stop offset="1" stop-color="#dcb878"/></linearGradient><clipPath id="petalas">${Array.from({ length: 8 }, () => `<path d="${petalaD}"/>`).join('')}</clipPath></defs><g clip-path="url(#petalas)">${DENTRO.map((n, i) => `<image href="../arte/${n}.webp" x="${(-CENTRO[n] * 466).toFixed(1)}" y="-130" width="466" height="260" opacity="${i ? 0 : 1}"/>`).join('')}</g><g id="traco" fill="url(#ouro)">${simboloSVG().replace(/<\/?svg[^>]*>/g, '')}</g></svg>`;
const florSvg = $('#flor svg'), janelas = $$('#petalas path'), imagens = $$('#flor image'), tracos = $$('#traco path'); let florT = 0, troca = 0, atual = 0, girou = 0;
const abre = (k, v) => { const e = suave(v), a = k * 45 + 22.5 - (1 - e) * 26; janelas[k].setAttribute('transform', `rotate(${a.toFixed(2)}) translate(${(32 * (1 - e)).toFixed(2)} 0) scale(${Math.max(.001, e).toFixed(4)})`); tracos[k].setAttribute('transform', `rotate(${a.toFixed(2)}) scale(${(2 * mix(.72, 1, e)).toFixed(4)})`); tracos[k].setAttribute('opacity', mix(.0, 1, clamp(e * 3)).toFixed(2)); };
function flor(dt) {
  florT += dt; let v = k => clamp((florT - .15 - k * .09) / 1.1);
  if (florT > 5.2 && !calmo) { troca += dt; const meio = .62; if (troca > meio && !flor.feita) { flor.feita = true; imagens[atual].setAttribute('opacity', 0); atual = (atual + 1) % DENTRO.length; imagens[atual].setAttribute('opacity', 1); } v = k => troca < meio ? 1 - clamp((troca - k * .03) / .42) : clamp((troca - meio - k * .06) / .9); if (troca > 2.2) { troca = 0; flor.feita = false; florT = 1.8; } }
  if (calmo) v = () => 1; for (let k = 0; k < 8; k++) abre(k, v(k)); girou += dt * (calmo ? 0 : 2.2); florSvg.style.transform = `rotateY(${(mao.vx * 16).toFixed(2)}deg) rotateX(${(mao.vy * -14).toFixed(2)}deg) rotate(${(girou + scrollY * .05).toFixed(2)}deg)`;
}

// ---------- os painéis. Um contexto WebGL só, um pedaço da tela para cada
const mao = { x: 0, y: 0, vx: 0, vy: 0, cx: 0, cy: 0 }; if (mouse) addEventListener('pointermove', e => { mao.cx = e.clientX; mao.cy = e.clientY; mao.x = e.clientX / innerWidth - .5; mao.y = e.clientY / innerHeight - .5; }, { passive: true });
const OBJ = [{ a: 'fruta-0', b: 'fruta-1', f: [.5, .493], larg: .60, raio: .31, jeito: 'fenda', g: [[-.30, .20, -.5, .92], [.06, -.04, .08, 1.05]] }, { a: 'concha-0', b: 'concha-1', f: [.5, .514], larg: .84, raio: .305, jeito: 'tampa', g: [[.34, -.08, 0, .98], [-.12, .03, 0, 1]] }, { a: 'orquidea-0', b: 'orquidea-1', f: [.5, .47], larg: 1, raio: .40, jeito: 'floresce', g: [[.22, .16, .18, 1.12], [-.08, -.03, -.04, .98]] }, { a: 'lanterna-0', b: 'lanterna-1', f: [.5, .507], larg: .60, raio: .285, jeito: 'luz', g: [[-.18, -.24, .08, 1], [.08, .03, -.02, 1.02]] }];
const caixa = $('.paineis'), tela = $('.paineis canvas'), paineis = $$('.painel').map((e, i) => ({ e, o: OBJ[i], t: 0, quer: 0 })), PISCA = [0, .75, .1, .9, .25, 1]; let cam = null, T = 0, mexeu = false;
const escolhe = i => paineis.forEach((p, k) => { p.quer = +(k === i); p.e.classList.toggle('aberto', k === i); });
paineis.forEach((p, i) => { p.e.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !estreito.matches) { mexeu = true; escolhe(i); } }); p.e.addEventListener('focus', () => { if (!estreito.matches) { mexeu = true; escolhe(i); } }); p.e.addEventListener('click', () => { if (!estreito.matches) { mexeu = true; escolhe(i); } }); });
function desenhaPaineis(dt) {
  const c = caixa.getBoundingClientRect(); if (c.bottom < -40 || c.top > innerHeight + 40) return; T += calmo ? 0 : dt; const rets = paineis.map(p => p.e.getBoundingClientRect());
  if (estreito.matches) paineis.forEach((p, i) => { const m = rets[i].top + rets[i].height / 2, on = Math.abs(m - innerHeight * .5) < rets[i].height * .46; if (p.quer !== +on) { p.quer = +on; p.e.classList.toggle('aberto', on); } });
  else if (!mexeu) { const n = Math.floor(desenhaPaineis.fila = (desenhaPaineis.fila ?? 0) + dt / 3.6) % 4; if (c.top < innerHeight * .55 && paineis[n].quer !== 1) escolhe(n); }
  paineis.forEach((p, i) => { const r = rets[i]; if (r.bottom < 0 || r.top > innerHeight) return; p.t = calmo ? p.quer : clamp(p.t + Math.sign(p.quer - p.t) * dt / 1.05); const { o } = p, w = r.width / r.height, k = suave(p.t), alta = estreito.matches ? .36 : .40, tam = Math.min(1.12, .88 * w / o.larg, .80 / (o.raio * 2)), v = calmo ? 0 : 1;
    const plano = img => ({ img, c: [w / 2, alta], f: [...o.f, tam, 0], lado: 2, luz: mix(.82, 1, k), foco: 0, g: o.g[0].map((d, j) => mix(d, o.g[1][j], k) + v * [.03 * Math.sin(T * .8 + i) + mao.vx * .45, .02 * Math.sin(T * 1.1 + i) + mao.vy * .3, .01 * Math.sin(T * .6 + i), 0][j]) }), a = plano(o.a), b = plano(o.b), passa = p.t > 0 && p.t < 1;
    cam.desenha({ a: p.t >= 1 ? b : a, b: passa ? b : null, tipo: PASSA[o.jeito], t: p.t, T, obj: o.raio * tam * a.g[3], ap: p.t > .5 ? 1 : PISCA[Math.min(5, Math.floor(p.t * 12))], borra: [0, 0, 0, 0], sim: [0, 0, .3, 0], sim2: [0, 0, 1, 0], mao: [0, 0] }, [r.left - c.left, r.top - c.top, r.width, r.height]); });
}
criarCamera(tela, ['seda', ...OBJ.flatMap(o => [o.a, o.b])], '../arte/').then(c => { cam = c; new ResizeObserver(() => cam.mede()).observe(caixa); }).catch(e => { console.warn('Sem WebGL:', e.message); document.documentElement.classList.add('semgl'); paineis.forEach(p => { p.e.style.backgroundImage = `url(../arte/${p.o.b}.webp)`; }); });

// ---------- a lista: a foto segue o mouse dentro de uma folha
const previa = $('#previa'), linhas = $$('#cuidados li'), segue = { x: 0, y: 0, r: 0 }; let fotos = null;
if (mouse) { const monta = () => { if (fotos) return; fotos = {}; for (const l of linhas) { const n = l.dataset.foto, i = new Image(); i.src = `../arte/${n}.webp`; i.alt = ''; i.style.objectPosition = `${{ 'concha-2': 82, 'fruta-2': 70, 'orquidea-2': 62, seda: 40 }[n] ?? 50}% 50%`; previa.append(i); fotos[n] = i; } folha(); }; const folha = () => { const w = previa.offsetWidth, h = previa.offsetHeight; previa.style.setProperty('--folha', `"M${w / 2} 0C${w * 1.12} ${h * .28} ${w * 1.08} ${h * .74} ${w / 2} ${h}C${-w * .08} ${h * .74} ${-w * .12} ${h * .28} ${w / 2} 0Z"`); };
  addEventListener('resize', folha); $('#cuidados').addEventListener('pointerenter', monta, { once: true });
  for (const l of linhas) l.addEventListener('pointerenter', () => { monta(); for (const n in fotos) fotos[n].classList.toggle('on', n === l.dataset.foto); fotos[l.dataset.foto].style.zIndex = segue.z = (segue.z || 0) + 1; if (!previa.classList.contains('on')) { segue.x = mao.cx; segue.y = mao.cy; } previa.classList.add('on'); });
  $('#cuidados ul').addEventListener('pointerleave', () => previa.classList.remove('on')); }

// ---------- rolagem: menu, veios de ouro, sinais, sombra das folhas na parede
const topo = $('#topo'), janela = $('.janela'), ouro = $('.janela .ouro'), sinais = $$('.sinais li'), contato = $('#contato'), menu = $$('nav a').map(a => ({ a, s: $(a.getAttribute('href')) }));
{ const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', 0); s.setAttribute('height', 0); s.style.position = 'absolute'; s.innerHTML = '<clipPath id="folha" clipPathUnits="objectBoundingBox"><path d="M.5 0C1.12 .26 1.08 .76 .5 1C-.08 .76-.12 .26 .5 0Z"/></clipPath>'; document.body.append(s); }
function rola() {
  topo.classList.toggle('fino', scrollY > 30); let on = null; for (const m of menu) { const r = m.s.getBoundingClientRect(); if (r.top < innerHeight * .45 && r.bottom > innerHeight * .45) on = m; } menu.forEach(m => m === on ? m.a.setAttribute('aria-current', 'true') : m.a.removeAttribute('aria-current'));
  const r = janela.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { const v = calmo ? 1 : clamp((innerHeight * .78 - r.top) / (r.height * .95)); ouro.style.setProperty('--v', (v * 118 - 16).toFixed(1)); }
  const q = sinais[0].getBoundingClientRect().top; sinais.forEach((s, i) => s.classList.toggle('on', calmo || q < innerHeight * (.72 - i * .09)));
}
// botões puxam de leve para o mouse
if (mouse && !calmo) for (const b of $$('.botao')) { b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.translate = `${((e.clientX - r.left) / r.width - .5) * 14}px ${((e.clientY - r.top) / r.height - .5) * 12}px`; }); b.addEventListener('pointerleave', () => { b.style.translate = ''; }); }

let antes = performance.now();
function laco(agora) {
  const ms = agora - antes, dt = clamp(ms / 1000, 0, .05); antes = agora; mao.vx += (mao.x - mao.vx) * Math.min(1, dt * 5); mao.vy += (mao.y - mao.vy) * Math.min(1, dt * 5); rola();
  if (scrollY < innerHeight * 1.15) flor(dt); if (cam) { desenhaPaineis(dt); if (ms < 200) cam.ritmo(ms); }
  if (previa.classList.contains('on')) { const w = previa.offsetWidth, h = previa.offsetHeight, dx = mao.cx - segue.x; segue.x += dx * Math.min(1, dt * 9); segue.y += (mao.cy - segue.y) * Math.min(1, dt * 9); previa.style.transform = `translate(${(segue.x + w * .22).toFixed(1)}px,${(segue.y - h / 2).toFixed(1)}px) rotate(${clamp(dx * .06, -14, 14).toFixed(2)}deg)`; }
  if (contato.getBoundingClientRect().top < innerHeight) { contato.style.setProperty('--px', (mao.vx * -36).toFixed(1)); contato.style.setProperty('--py', (mao.vy * -24).toFixed(1)); }
  requestAnimationFrame(laco);
}
requestAnimationFrame(laco);

// ---------- proposta: os botões ainda não levam a lugar nenhum
let some = 0; for (const b of $$('[data-agenda]')) b.addEventListener('click', () => { const a = $('#aviso'); a.textContent = 'No site final, este botão abre o WhatsApp da clínica.'; a.classList.add('on'); clearTimeout(some); some = setTimeout(() => a.classList.remove('on'), 3200); });
window.__inside = { pronto: () => !!cam, escolhe: i => { mexeu = true; escolhe(i); }, mao };
