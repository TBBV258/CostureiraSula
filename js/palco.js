/* Movimento: a figura que passa suavemente de umas medidas para outras, a fita que se arrasta e a página de início. */
const semMovimento = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Palco: desenha a figura num elemento e anima as mudanças. */
function criarPalco(el) {
  let de = null, est = null, op = {}, quadro = 0;
  const suave = t => 1 - (1 - t) ** 3, mix = (a, b, t) => a + (b - a) * t;
  function pintar(e) { el.innerHTML = Manequim.svg({ ...op, medidas: e.m, folga: e.f, cy: e.cy, zoom: e.z, vestir: e.v, traco: e.t }); }
  return {
    mostrar(o, rapido) {
      const alvo = { m: Manequim.resolver(o.medidas || {}, o.figura || 'mulher', o.peca), f: Object.fromEntries(Object.keys(AJUSTES.sem.v).map(k => [k, o.folga?.[k] || 0])), cy: o.cy ?? Manequim.centro(o.ativa), z: o.perto ? 1 : 0, v: 1, t: 1 };
      const novaFita = op.ativa !== o.ativa, novaPeca = op.peca !== o.peca;
      op = o; cancelAnimationFrame(quadro);
      if (!est || rapido || semMovimento()) { est = alvo; return pintar(est); }
      de = { ...est, v: novaPeca ? 0 : est.v, t: novaFita ? 0 : est.t };
      const t0 = performance.now(), dur = novaPeca ? 620 : 460;
      const passo = agoraMs => {
        if (!el.isConnected) return;
        const t = Math.min(1, Math.max(0, (agoraMs - t0) / dur)), s = suave(t), n = (a, b) => Object.fromEntries(Object.keys(b).map(k => [k, mix(a[k] ?? b[k], b[k], s)]));
        est = { m: n(de.m, alvo.m), f: n(de.f, alvo.f), cy: mix(de.cy, alvo.cy, s), z: mix(de.z, alvo.z, s), v: mix(de.v, 1, s), t: mix(de.t, 1, s) };
        pintar(est); if (t < 1) quadro = requestAnimationFrame(passo);
      };
      passo(t0); quadro = requestAnimationFrame(passo);
    }
  };
}

/* Fita métrica que se arrasta. ler() devolve o valor atual, mudar(v) recebe o novo. */
const PX = 12, tiraHtml = `<div class="tira">${Array.from({ length: 51 }, (_, i) => `<i style="left:${i * 5 * PX}px">${i * 5 || ''}</i>`).join('')}</div>`;
function criarFita(el, ler, mudar) {
  el.innerHTML = tiraHtml; const tira = el.firstChild; let x0 = null, v0, mexeu;
  const por = v => (tira.style.transform = `translateX(${-v * PX}px)`);
  el.onpointerdown = e => { x0 = e.clientX; mexeu = false; v0 = ler(); el.classList.add('presa'); el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => {
    if (x0 == null || (!mexeu && Math.abs(e.clientX - x0) < 4)) return;
    mexeu = true; const v = Math.min(250, Math.max(1, Math.round((v0 - (e.clientX - x0) / PX) * 2) / 2));
    if (v !== ler()) mudar(v); por(v);
  };
  el.onpointerup = el.onpointercancel = () => { x0 = null; el.classList.remove('presa'); };
  por(ler()); return { por };
}

/* ---------- página de início ---------- */
const MONTRA = [
  { peca: 'vestido', frase: 'Um vestido começa na cintura', medida: 'waist', cor: '#38b6ff' },
  { peca: 'blusa', frase: 'Uma blusa começa no busto', medida: 'bust', cor: '#ffd534' },
  { peca: 'saia', frase: 'Uma saia começa na anca', medida: 'hip', cor: '#ff8a6b' },
  { peca: 'calcas', frase: 'Umas calças começam no comprimento', medida: 'outseam', cor: '#b9a8ff' },
  { peca: 'casaco', frase: 'Um casaco começa no peito', medida: 'chest', cor: '#8fdcff' }
];
const PASSOS = [
  ['Escolha a peça', 'Cada peça pede as suas medidas. Uma saia pede cinco, um vestido pede dezanove. A ficha mostra só as que vai usar.'],
  ['Siga a fita', 'A fita aparece no sítio certo do corpo, com a explicação ao lado. Meça, escreva o número e passe à seguinte.'],
  ['Decida como assenta', 'Justo, normal ou largo. A folga soma-se à medida do corpo e fica pronta a medida para cortar.'],
  ['Volte a medir quando for preciso', 'A ficha nova começa com as medidas da anterior e mostra o que mudou desde a última vez.']
];
let aoRolar = null;
function montarInicio(tela, temClientes) {
  let n = 0, medidas = {};
  tela.innerHTML = `<div class="inicio"><section class="heroi" aria-roledescription="carrossel" aria-label="Peças">
    <div class="heroi-texto"><div id="frase" aria-live="polite"></div><p>Guarde as medidas de cada cliente e tenha-as prontas para a próxima costura.</p>
      <div class="acoes">${temClientes ? '<a class="b" href="#clientes">Abrir os meus clientes</a><button class="b vazio" data-ac="novo-cliente">Adicionar cliente</button>' : '<button class="b" data-ac="novo-cliente">Adicionar cliente</button><button class="b vazio" data-ac="exemplo">Ver com um exemplo</button>'}</div></div>
    <div class="heroi-palco"><div class="figura" id="montra"></div></div>
    <div class="heroi-pecas" role="group" aria-label="Escolher peça">${MONTRA.map((s, i) => `<button type="button" data-slide="${i}" aria-pressed="false">${Manequim.icone(s.peca)}<span>${PECAS[s.peca].nome.replace(' ou camisa', '')}</span></button>`).join('')}</div>
    <div class="heroi-fita"><p><b id="valor"></b> Arraste a fita e veja a peça mudar.</p><div class="fita" id="fita-montra" aria-hidden="true"></div></div>
  </section>
  <section class="percurso" aria-label="Como funciona"><div class="percurso-palco"><div class="figura" id="percurso-fig"></div><p id="percurso-nota" aria-hidden="true"></p></div>
    <ol>${PASSOS.map(([t, d]) => `<li><h2>${t}</h2><p>${d}</p></li>`).join('')}</ol></section>
  <section class="fecho"><h2>O próximo cliente já pode entrar</h2><button class="b" data-ac="novo-cliente">Adicionar cliente</button><p>As fichas ficam guardadas neste aparelho e só aqui.</p></section></div>`;
  const q = s => tela.querySelector(s), heroi = q('.heroi'), palco = criarPalco(q('#montra')); let fita;
  const valor = () => medidas[MONTRA[n].medida] || tipico(MONTRA[n].medida, 'mulher');
  function pintar(rapido) {
    const s = MONTRA[n];
    palco.mostrar({ medidas, peca: s.peca, ativa: s.medida, folga: AJUSTES.justo.v }, rapido);
    q('#valor').textContent = `${nomeMedida(s.medida, s.medida === 'chest' ? 'homem' : 'mulher')}: ${String(valor()).replace('.', ',')} cm.`;
  }
  function slide(i, rapido) {
    n = (i + MONTRA.length) % MONTRA.length; medidas = {}; const s = MONTRA[n];
    heroi.style.setProperty('--cor', s.cor); q('#frase').innerHTML = `<h1>${s.frase}</h1>`;
    tela.querySelectorAll('[data-slide]').forEach((b, j) => b.setAttribute('aria-pressed', j === n));
    pintar(rapido); fita ? fita.por(valor()) : (fita = criarFita(q('#fita-montra'), valor, v => { medidas[MONTRA[n].medida] = Math.min(180, Math.max(20, v)); pintar(true); }));
  }
  q('.heroi-pecas').onclick = e => { const b = e.target.closest('[data-slide]'); if (b) slide(+b.dataset.slide); };
  q('.heroi-pecas').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); slide(n + d); tela.querySelectorAll('[data-slide]')[n].focus(); } };
  slide(0, true);

  /* Percurso: o scroll escolhe o passo, move a fita e alarga a folga. */
  const fig = criarPalco(q('#percurso-fig')), nota = q('#percurso-nota'), itens = [...tela.querySelectorAll('.percurso li')]; let antes = '';
  const desenhar = () => {
    const meio = innerHeight * (innerWidth > 860 ? .5 : .86); let i = 0, p = 0;
    itens.forEach((li, j) => { const c = li.getBoundingClientRect(); if (c.top <= meio) { i = j; p = Math.min(1, Math.max(0, (meio - c.top) / c.height)); } });
    itens.forEach((li, j) => li.classList.toggle('vivo', j === i));
    let o, txt, continuo = false;
    if (i === 0) { const s = MONTRA[Math.min(4, Math.floor(p * 5))]; o = { peca: s.peca }; txt = `${PECAS[s.peca].nome}: ${medidasDaPeca(s.peca, 'mulher').length} medidas`; }
    else if (i === 1) { const k = ['neck', 'bust', 'waist', 'hip', 'knee'][Math.min(4, Math.floor(p * 5))]; o = { ativa: k }; txt = nomeMedida(k, 'mulher'); }
    else if (i === 2) { const a = Math.round(p * 14); o = { peca: 'vestido', ativa: 'waist', folga: Object.fromEntries(Object.keys(AJUSTES.sem.v).map(k => [k, a])) }; txt = `74 cm de cintura + ${a} de folga = ${74 + a} cm`; continuo = true; }
    else { const a = Math.round(p * 6) / 2; o = { peca: 'vestido', ativa: 'waist', medidas: { waist: 74 + a, hip: 100 + a, bust: 92 + a } }; txt = a ? `Cintura: +${String(a).replace('.', ',')} cm desde a última vez` : 'Cintura: igual à última vez'; }
    const chave = i + txt; if (chave === antes) return;
    const mesmo = antes[0] === String(i); antes = chave; nota.textContent = txt; fig.mostrar(o, continuo && mesmo);
  };
  let pedido = 0; aoRolar = () => { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(() => itens[0].isConnected && desenhar()); };
  desenhar();
}
addEventListener('scroll', () => aoRolar?.(), { passive: true }); addEventListener('resize', () => aoRolar?.());
