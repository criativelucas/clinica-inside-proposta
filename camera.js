// A câmera do filme: duas fotos por vez, em perspectiva, e uma passagem entre elas. Cada objeto abre do seu jeito.
// O símbolo da Inside também é desenhado aqui: 8 pétalas, 24 crescentes, medidos no logo.
export const PASSA = { corte: 1, petalas: 2, fenda: 3, tampa: 4, floresce: 5, luz: 6, veios: 7, seda: 8 };

// crescente = o que sobra entre dois círculos que passam pelas mesmas pontas. Eixo x: do centro para a ponta da pétala
const circulo = ([ax, ay], [bx, by], [cx, cy]) => { const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)), a = ax * ax + ay * ay, b = bx * bx + by * by, c = cx * cx + cy * cy, x = (a * (by - cy) + b * (cy - ay) + c * (ay - by)) / d, y = (a * (cx - bx) + b * (ax - cx) + c * (bx - ax)) / d; return [x, y, Math.hypot(ax - x, ay - y)]; };
const lua = (p, fora, dentro, q) => ({ p, q, fora: circulo(p, fora, q), dentro: circulo(p, dentro, q) });
const GRANDE = lua([.32, .004], [.62, .215], [.64, .145], [.99, .146]), PEQUENA = lua([.405, .004], [.565, .068], [.556, .038], [.724, -.020]);
/** janela de uma pétala (o miolo entre os crescentes), raio 100, apontando para a direita */
export const petalaD = (() => { const r = +(GRANDE.fora[2] * 100).toFixed(2); return `M32 0A${r} ${r} 0 0 0 99 14.6Q109 9.5 117 0Q109-9.5 99-14.6A${r} ${r} 0 0 0 32 0Z`; })();
/** o mesmo símbolo em SVG, para o topo da página */
export const simboloSVG = () => { const n = v => +(v * 50).toFixed(2), d = (l, s) => `M${n(l.p[0])} ${n(l.p[1] * s)}A${n(l.fora[2])} ${n(l.fora[2])} 0 0 ${s > 0 ? 0 : 1} ${n(l.q[0])} ${n(l.q[1] * s)}A${n(l.dentro[2])} ${n(l.dentro[2])} 0 0 ${s > 0 ? 1 : 0} ${n(l.p[0])} ${n(l.p[1] * s)}Z`; return `<svg viewBox="-51 -51 102 102" aria-hidden="true">${Array.from({ length: 8 }, (_, k) => `<path transform="rotate(${k * 45 + 22.5})" d="${d(GRANDE, 1)}${d(GRANDE, -1)}${d(PEQUENA, k % 2 ? -1 : 1)}"/>`).join('')}</svg>`; };

const v3 = a => `vec3(${a.map(v => v.toFixed(5)).join(',')})`;
const VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FRAG = `#version 300 es
precision highp float;
#define FC (gl_FragCoord.xy-orig)
uniform vec2 orig,R,cA,cB,lado,luz,foco,mao;uniform vec4 fA,fB,gA,gB,borra,sim,sim2;uniform float t,T,texel,obj,ap;uniform int tipo;
uniform sampler2D tA,tB,tS;out vec4 o;
// f: centro na foto e tamanho | g: giro da câmera (y, x, z) e aproximação | c: ponto da tela | medidas em alturas de tela, y para baixo
const vec3 OURO=vec3(.86,.70,.42),FUNDO=vec3(.090,.063,.043);
float ruido(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nuvem(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ruido(i),ruido(i+vec2(1,0)),f.x),mix(ruido(i+vec2(0,1)),ruido(i+vec2(1,1)),f.x),f.y);}
mat2 gira(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 le(sampler2D s,vec2 uv,float l){float fora=length(max(abs(uv-.5)-.496,0.));l=max(l,fora>0.?log2(1.+fora*700.):0.);vec3 c=textureLod(s,clamp(uv,.004,.996),l).rgb;return mix(c,FUNDO*.7,smoothstep(.02,.45,fora));}
vec3 plano(sampler2D s,vec2 p,vec4 f,vec4 g,float l0){
  const float D=1.7;vec3 r=vec3(p,D);
  mat3 gy=mat3(cos(g.x),0.,-sin(g.x),0.,1.,0.,sin(g.x),0.,cos(g.x)),gx=mat3(1.,0.,0.,0.,cos(g.y),sin(g.y),0.,-sin(g.y),cos(g.y));mat3 M=gy*gx;vec3 X=M*vec3(1.,0.,0.),Y=M*vec3(0.,1.,0.),N=M*vec3(0.,0.,1.);
  float k=D*N.z/max(dot(r,N),.12);vec3 P=r*k-vec3(0.,0.,D);vec2 q=gira(g.z)*vec2(dot(P,X),dot(P,Y))/(f.z*g.w);
  vec2 uv=f.xy+q*vec2(1./1.7917,1.);float l=max(0.,l0+log2(texel/(f.z*g.w)*max(k,.4)));
  // relevo: o que é claro está mais perto da câmera e anda mais do que o fundo
  float perto=dot(textureLod(s,clamp(uv,.02,.98),5.).rgb,vec3(.333));uv+=vec2(g.x,-g.y)*(perto-.16)*.16;
  return le(s,uv,l);}
vec3 cena(sampler2D s,vec2 p,vec4 f,vec4 g,float ld,float lz,float fo){
  vec3 c=vec3(0.);float forca=length(borra)+fo*.05;int n=forca>.015?9:1;float grao=ruido(FC.xy*1.3+7.);
  for(int i=0;i<n;i++){float e=n==1?0.:(float(i)+grao)/float(n)-.5;vec2 q=p+borra.xy*e+p*borra.z*e;q=gira(borra.w*e)*q;if(fo>.01){float a=(float(i)+grao)*2.4;q+=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/float(n))*fo*.05;}c+=plano(s,q,f,g,n==1?0.:1.+fo*2.4);}
  c/=float(n);vec2 u=FC.xy/R;float w=ld>1.5?1.-smoothstep(.36,.60,u.y):ld>.5?smoothstep(.44,.74,u.x):ld>-.5?0.:1.-smoothstep(.26,.58,u.x);
  c=mix(c,FUNDO*.55,w*.86);c*=1.-.45*smoothstep(.45,1.25,length(p));return c*lz;}

// ---------- o símbolo. Devolve a distância até a borda (positivo dentro), em raios
const vec3 GF=${v3(GRANDE.fora)},GD=${v3(GRANDE.dentro)},PF=${v3(PEQUENA.fora)},PD=${v3(PEQUENA.dentro)};
float lua(vec2 q,vec3 f,vec3 d){return min(f.z-length(q-f.xy),length(q-d.xy)-d.z);}
float simbolo(vec2 q,float abre,float nasce){float a=atan(q.y,q.x)+6.28318,k=floor(a/.785398),m=mod(k,8.);vec2 e=gira((k+.5)*.785398)*vec2(1.,0.),v=vec2(dot(q,e),q.y*e.x-q.x*e.y);
  float n=clamp(nasce*1.9-m*.1125,0.,1.);n=n*n*(3.-2.*n);if(n<.01)return -1.;v=gira((1.-n)*.9)*(v-vec2(.32+abre,0.))/n+vec2(.32,0.);
  float g=lua(vec2(v.x,abs(v.y)),GF,GD),p=lua(vec2(v.x,mod(k,2.)>.5?-v.y:v.y),PF,PD);return max(g,p)*n;}

vec4 ouro(vec2 tela,vec3 c){ // sim: x, y, raio, força | sim2: abertura, giro, nascer, relevo na parede
  if(sim.w<.003)return vec4(c,1.);vec2 q=gira(sim2.y)*(tela-sim.xy)/sim.z;float r=length(q);if(r>1.5+sim2.x)return vec4(c,1.);
  float d=simbolo(q,sim2.x,sim2.z),px=1./(R.y*sim.z),m=smoothstep(-px,px,d);
  if(sim2.w>.5){ // gravado na parede: sombra de um lado, luz do outro
    vec2 z=vec2(.010,.013);float so=simbolo(q-z*1.6,sim2.x,sim2.z),s2=simbolo(q-z*3.2,sim2.x,sim2.z);float sombra=.5*smoothstep(-.022,.012,so)+.5*smoothstep(-.05,.02,s2);
    c*=1.-.42*sombra*sim.w*(1.-m);float brilho=smoothstep(.0,.02,d)*(1.-smoothstep(.012,.05,simbolo(q+z*.9,sim2.x,sim2.z)));c=mix(c,vec3(1.,.95,.84)*(.90+.16*brilho),m*sim.w);return vec4(c,1.);}
  vec2 n=vec2(simbolo(q+vec2(.004,0.),sim2.x,sim2.z)-simbolo(q-vec2(.004,0.),sim2.x,sim2.z),simbolo(q+vec2(0.,.004),sim2.x,sim2.z)-simbolo(q-vec2(0.,.004),sim2.x,sim2.z))/.008;
  float alto=clamp(d/.030,0.,1.),l=dot(n,normalize(vec2(-.6,-.8)+mao*1.4))*(1.-alto*.55),faixa=.5+.5*sin((q.x*.9-q.y*.7)*5.+T*.35+mao.x*5.);
  vec3 metal=mix(vec3(.36,.22,.10),vec3(.93,.76,.48),smoothstep(-.7,.6,-l+faixa*.7));metal+=vec3(1.,.93,.75)*pow(clamp(-l*.7+faixa*.55,0.,1.),5.)*.9;
  float sombra=smoothstep(-.10,.02,simbolo(q-vec2(.02,.05),sim2.x,sim2.z));c*=1.-.5*sombra*sim.w*(1.-m);
  return vec4(mix(c,metal,m*sim.w),1.);}

float lobos(vec2 q,float n,float fundo){return mix(fundo,1.,pow(abs(cos(atan(q.y,q.x)*n*.5)),.6));}
void main(){
  vec2 tela=vec2(FC.x,R.y-FC.y)/R.y,asp=vec2(R.x/R.y,1.),pc=tela-asp*.5,pA=tela-cA,pB=tela-cB;float px=1./R.y;vec3 c;
  #define A(p) cena(tA,p,fA,gA,lado.x,luz.x,foco.x)
  #define B(p) cena(tB,p,fB,gB,lado.y,luz.y,foco.y)
  float k=t*t*(3.-2.*t);
  if(tipo==0)c=A(pA);
  else if(tipo==1){float b=smoothstep(.42,.58,t);c=b<=0.?A(pA):b>=1.?B(pB):mix(A(pA),B(pB),b);}
  else if(tipo==2){vec2 q=gira(sim2.y)*(tela-sim.xy);float e=ap*lobos(q,8.,.56),d=e-length(q),m=smoothstep(-px,px,d);
    c=m<=0.?A(pA):m>=1.?B(pB):mix(A(pA),B(pB),m);float s=.02+ap*.10;c*=1.-.6*exp(-max(d,0.)/s)*m;c+=OURO*exp(-abs(d)/(.004+ap*.012))*.9*(1.-smoothstep(1.5,2.6,ap));}
  else if(tipo==3){ // a casca abre no meio, como um olho
    vec2 di=normalize(vec2(-.34,1.)),pe=vec2(di.y,-di.x);float y=dot(pA,di),x=dot(pA,pe),L=obj*mix(.25,1.5,min(1.,t*1.8)),g=obj*1.35*k*max(0.,1.-y*y/(L*L)),d=g-abs(x),m=smoothstep(-px*1.5,px*1.5,d);
    float fim=smoothstep(.80,1.,t),emp=g*exp(-max(-d,0.)/(obj*.45));vec3 a=m<1.?A(pA-pe*sign(x)*emp*.85):vec3(0.),b=m>0.||fim>0.?B(pB):vec3(0.);
    a*=1.-.55*exp(d/.05)*step(d,0.)*step(.002,g)*smoothstep(obj*1.05,obj*.85,length(pA));b*=1.+.9*(1.-t)*smoothstep(.0,.2,g);b*=1.-.55*exp(-max(d,0.)/.02)*(1.-fim);c=mix(a,b,max(m,fim));c+=OURO*exp(-abs(d)/.006)*.5*smoothstep(0.,.03,g)*(1.-fim)*smoothstep(obj*1.06,obj*.92,length(pA));}
  else if(tipo==4){ // a tampa sobe pela borda de baixo, presa na dobradiça de cima
    float h=-obj*.94,esc=mix(1.,.40,k),w=obj*1.34;vec2 p=pA;p.y=h+(pA.y-h)/esc;float borda=obj*.95*pow(max(0.,1.-pow(abs(pA.x)/w,2.4)),.5),d=(borda-p.y)*esc,fim=smoothstep(.66,1.,t),dentro=step(abs(pA.x),w);
    float m=mix(1.,smoothstep(px*1.5,-px*1.5,d),dentro);vec3 a=m<1.?A(p)*(1.-.45*k):vec3(0.),b=B(pB);
    b*=1.-.75*exp(min(d,0.)/(.03+.10*k))*dentro*(1.-fim)*step(d,0.);b*=1.+.7*sin(t*3.14159)*exp(-dot(pB,pB)/(obj*obj*.5));c=mix(a,b,max(m,fim));c+=OURO*exp(-abs(d)/.007)*.8*dentro*smoothstep(0.,.12,t)*(1.-fim);}
  else if(tipo==5){float r=length(pB),e=obj*mix(-.1,2.6,k)*lobos(gira(1.5708+(1.-k)*.7)*pB,5.,.72),m=smoothstep(-.10,.10,e-r);vec3 a=m<1.?A(pA/(1.-.18*k)):vec3(0.),b=m>0.?B(gira((1.-k)*.7)*pB):vec3(0.);c=mix(a,b,m);c+=OURO*.35*exp(-abs(e-r)/.05)*sin(t*3.14159)*smoothstep(obj*1.05,obj*.6,e);}
  else if(tipo==6){float r=length(pA)/obj,m=clamp(t*2.2-r*.75*(1.-t)+(nuvem(pA*7.)-.5)*.3*(1.-t),0.,1.);m*=ap;c=mix(A(pA),B(pB),m);c+=vec3(1.,.72,.34)*exp(-r*2.2)*.30*ap*sin(min(1.,t*1.3)*3.14159);}
  else if(tipo==7){float f=mix(-.12,1.2,t),y=tela.y+(nuvem(tela*5.)-.5)*.16,m=smoothstep(f+.02,f-.10,y);vec3 a=A(pA),b=B(pB);c=mix(a,b,m);c+=vec3(1.,.74,.36)*max(b.r-b.b-(a.r-a.b),0.)*3.2*exp(-abs(y-f)*7.);}
  else{ // uma pétala de seda atravessa a tela
    float larg=.50,alt=1.35,rr=(alt*alt+larg*larg)/(2.*larg),of=rr-larg,xc=mix(asp.x*.5+.95,-asp.x*.5-.95,t);vec2 q=gira(-.42+t*.5)*(pc-vec2(xc,0.));float d=rr-max(length(q-vec2(of,0.)),length(q+vec2(of,0.)));
    vec2 n=gira(-.42+t*.5)*(pc-vec2(xc,0.));bool dir=n.x>0.;c=dir?B(pB):A(pA);c*=1.-.6*exp(min(d,0.)/.10);
    if(d>-px){vec3 s=textureLod(tS,vec2(.5+q.x*.42,.5+q.y*.36),1.5).rgb*(1.05-.5*smoothstep(.10,0.,abs(q.x+.05*sin(q.y*2.))));s+=OURO*exp(-max(d,0.)/.008)*.7;c=mix(c,s,smoothstep(-px,px,d));}}
  c=ouro(tela,c).rgb;
  c=mix(c,c*c*(3.-2.*c),.22);c+=(ruido(FC.xy+fract(T)*61.)-.5)*.035;o=vec4(clamp(c,0.,1.),1.);}`;

export async function criarCamera(tela, fotos, pasta = 'arte/') {
  const g = tela.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) throw Error('sem WebGL2');
  const monta = (tipo, src) => { const s = g.createShader(tipo); g.shaderSource(s, src); g.compileShader(s); return s; };
  const prog = g.createProgram(), frag = monta(g.FRAGMENT_SHADER, FRAG); g.attachShader(prog, monta(g.VERTEX_SHADER, VERT)); g.attachShader(prog, frag); g.linkProgram(prog);
  const par = g.getExtension('KHR_parallel_shader_compile'); while (par && !g.isContextLost() && !g.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 16));
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw Error(g.getShaderInfoLog(frag) || g.getProgramInfoLog(prog) || 'WebGL perdido'); g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(prog, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  const u = new Proxy({}, { get: (o, n) => o[n] ??= g.getUniformLocation(prog, n) });
  const carrega = (t, nome) => new Promise(ok => { const im = new Image(); im.onerror = ok; im.onload = () => { g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); ok(); }; im.src = `${pasta}${nome}.webp`; });
  const tex = {}, prontas = fotos.map(nome => { const t = tex[nome] = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array([23, 16, 11])); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return carrega(t, nome); });
  g.uniform1i(u.tA, 0); g.uniform1i(u.tB, 1); g.uniform1i(u.tS, 2);
  let dpr = Math.min(devicePixelRatio || 1, 1.6), lentos = 0; const liga = (n, t) => { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, t); };
  const cam = {
    primeira: prontas[0],
    mede() { tela.width = Math.round(tela.clientWidth * dpr); tela.height = Math.round(tela.clientHeight * dpr); g.viewport(0, 0, tela.width, tela.height); },
    // ponytail: baixa a resolução quando engasga; nunca sobe de volta
    ritmo(ms) { lentos = ms > 40 && ms < 200 ? lentos + 1 : Math.max(0, lentos - 1); if (lentos > 20 && dpr > .8) { dpr *= .8; lentos = 0; cam.mede(); } },
    // ret: [x, y, largura, altura] em pixels da tela, para desenhar só um pedaço
    desenha(e, ret) {
      const b = e.b ?? e.a, [rx, ry, rw, rh] = ret ? ret.map(v => Math.round(v * dpr)) : [0, 0, tela.width, tela.height], oy = tela.height - ry - rh; g.viewport(rx, oy, rw, rh); g[ret ? 'enable' : 'disable'](g.SCISSOR_TEST); if (ret) g.scissor(rx, oy, rw, rh); g.uniform2f(u.orig, rx, oy); liga(0, tex[e.a.img]); liga(1, tex[b.img]); liga(2, tex.seda); g.uniform2f(u.R, rw, rh);
      for (const [L, s] of [['A', e.a], ['B', b]]) { g.uniform2fv(u['c' + L], s.c); g.uniform4fv(u['f' + L], s.f); g.uniform4fv(u['g' + L], s.g); }
      g.uniform2f(u.lado, e.a.lado, b.lado); g.uniform2f(u.luz, e.a.luz, b.luz); g.uniform2f(u.foco, e.a.foco, b.foco); g.uniform2f(u.mao, e.mao[0], e.mao[1]);
      g.uniform4fv(u.borra, e.borra); g.uniform4fv(u.sim, e.sim); g.uniform4fv(u.sim2, e.sim2); g.uniform1i(u.tipo, e.b ? e.tipo : 0); for (const n of ['T', 't', 'obj', 'ap']) g.uniform1f(u[n], e[n]);
      g.uniform1f(u.texel, 768 / rh); g.drawArrays(g.TRIANGLES, 0, 3);
    },
  };
  cam.mede(); return cam;
}
