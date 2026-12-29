/* Provador: a modelo 3D veste a peça em que se toca. As imagens estão em modelo/, todas com o mesmo enquadramento, por isso sobrepõem-se. */
const TECIDOS = {
  sol: ['Capulana sol'], folha: ['Capulana folhas'], ondas: ['Capulana ondas'], losango: ['Capulana losangos'], risca: ['Riscas azuis'], bola: ['Bolinhas'],
  branco: ['Branco', '#ece9e2'], preto: ['Preto', '#24242a'], ganga: ['Ganga', '#2f5f92'], amarelo: ['Amarelo', '#e8b13c'], vermelho: ['Vermelho', '#b72d27'], terracota: ['Terracota', '#b5623a'], ouro: ['Dourado', '#cf9a48'], azul: ['Azul', '#2f7fca']
};
/* lugar: o que ocupa no corpo; z: ordem das camadas; ficha: tipo de ficha de medidas */
const PROVA = [
  { id: 'vestido-rodado', nome: 'Vestido rodado', cat: 'Vestidos', lugar: 'vestido', z: 3, ficha: 'vestido', t: ['sol', 'ondas', 'folha'] },
  { id: 'camisa', nome: 'Camisa de botões', cat: 'Blusas', lugar: 'cima', z: 3, ficha: 'blusa', t: ['risca', 'branco', 'bola'] },
  { id: 'saia-rodada', nome: 'Saia rodada', cat: 'Saias e calças', lugar: 'baixo', z: 2, ficha: 'saia', t: ['losango', 'sol', 'folha'] },
  { id: 'lenco', nome: 'Lenço de cabeça', cat: 'Acessórios', lugar: 'cabeca', z: 7, t: ['sol', 'losango', 'ondas'] },
  { id: 'vestido-comprido', nome: 'Vestido comprido', cat: 'Vestidos', lugar: 'vestido', z: 3, ficha: 'vestido', t: ['folha', 'losango', 'terracota'] },
  { id: 'quimono', nome: 'Quimono', cat: 'Casacos', lugar: 'fora', z: 5, ficha: 'casaco', t: ['sol', 'folha', 'losango'] },
  { id: 'calcas', nome: 'Calças largas', cat: 'Saias e calças', lugar: 'baixo', z: 2, ficha: 'calcas', t: ['ganga', 'branco', 'vermelho'] },
  { id: 'blusa', nome: 'Blusa solta', cat: 'Blusas', lugar: 'cima', z: 3, ficha: 'blusa', t: ['branco', 'ondas', 'amarelo'] },
  { id: 'colar', nome: 'Colar de contas', cat: 'Acessórios', lugar: 'pescoco', z: 4, t: ['ouro', 'azul', 'vermelho'] },
  { id: 'casaco', nome: 'Casaco curto', cat: 'Casacos', lugar: 'fora', z: 5, ficha: 'casaco', t: ['ganga', 'amarelo', 'vermelho'] },
  { id: 'saia-lapis', nome: 'Saia lápis', cat: 'Saias e calças', lugar: 'baixo', z: 2, ficha: 'saia', t: ['ganga', 'ondas', 'preto'] },
  { id: 'top', nome: 'Top sem mangas', cat: 'Blusas', lugar: 'cima', z: 1, ficha: 'blusa', t: ['amarelo', 'preto', 'losango'] },
  { id: 'brincos', nome: 'Argolas', cat: 'Acessórios', lugar: 'orelhas', z: 6, t: ['ouro', 'azul', 'vermelho'] }
];
let pecaSugerida = null; /* a ficha nova começa com a peça que estava a ser provada */
const daProva = id => PROVA.find(p => p.id === id);
const amostra = t => (TECIDOS[t][1] ? `background:${TECIDOS[t][1]}` : `background-image:url(modelo/tecido-${t}.webp)`);

function htmlProvador(temClientes) {
  const faixa = ['Vestidos', 'Blusas', 'Saias', 'Calças', 'Casacos', 'Capulana', 'Feito à medida'].map(x => `<span>${x}</span>`).join('');
  return `<section class="provador" aria-label="Provador">
    <div class="faixa" aria-hidden="true"><div>${faixa.repeat(6)}</div></div>
    <div class="prova-titulo"><h1>Prove antes de costurar</h1><p>Treze peças para combinar. Toque numa e veja-a vestida.</p>${temClientes ? '<a class="texto" href="#clientes">Abrir os meus clientes</a>' : '<button class="texto" data-ac="exemplo">Ver uma ficha de exemplo</button>'}</div>
    <div class="prova-cat" role="group" aria-label="Categorias">${['Tudo', 'Vestidos', 'Blusas', 'Saias e calças', 'Casacos', 'Acessórios'].map((c, i) => `<button type="button" data-cat="${c}" aria-pressed="${!i}">${c}</button>`).join('')}</div>
    <div class="modelo" id="modelo" role="img"></div>
    <div class="prova-pecas" id="prova-pecas"></div>
    <div class="prova-atalhos"><button type="button" data-p="sorte" aria-label="Combinar ao acaso" title="Combinar ao acaso"><svg viewBox="0 0 24 24"><path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/></svg></button><button type="button" data-p="inicio" aria-label="Voltar ao início" title="Voltar ao início"><svg viewBox="0 0 24 24"><path d="M4 5v5h5M4.5 10a8 8 0 1 1-.5 4"/></svg></button></div>
    <div class="prova-barra" id="prova-barra" aria-live="polite"></div>
    <div class="prova-setas"><button type="button" data-p="antes" aria-label="Peças anteriores"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" data-p="depois" aria-label="Mais peças"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
  </section>`;
}

function montarProvador(raiz) {
  const q = s => raiz.querySelector(s), palco = q('#modelo'), tecido = Object.fromEntries(PROVA.map(p => [p.id, p.t[0]]));
  const inicial = () => ({ vestido: 'vestido-rodado', orelhas: 'brincos' });
  let look = inicial(), foco = 'vestido-rodado', cat = 'Tudo', pos = 0;
  const lista = () => PROVA.filter(p => cat === 'Tudo' || p.cat === cat);
  const vestidas = () => Object.values(look).filter(Boolean);
  const caminho = id => `modelo/${id}_${tecido[id]}.webp`;

  function camada(chave, src, z) {
    let el = palco.querySelector(`[data-camada="${chave}"]`);
    if (el && el.dataset.src === src) return;
    const novo = new Image(); novo.alt = ''; novo.dataset.camada = chave; novo.dataset.src = src; novo.style.zIndex = z; novo.decoding = 'async';
    if (el) { el.dataset.camada = 'velha'; }
    /* só troca depois de a imagem chegar, para a modelo nunca ficar sem a peça */
    const entrar = () => { if (!novo.isConnected) return; novo.classList.add('dentro'); setTimeout(() => el?.remove(), 420); };
    novo.onload = entrar; novo.onerror = () => novo.remove(); novo.src = src; palco.append(novo); if (novo.complete) entrar();
  }
  function pintar() {
    camada('corpo', look.cabeca ? 'modelo/base-lenco.webp' : 'modelo/base.webp', 0);
    const ids = vestidas();
    palco.querySelectorAll('[data-camada]').forEach(i => { const c = i.dataset.camada; if (c !== 'corpo' && c !== 'velha' && !ids.includes(c)) { i.dataset.camada = 'velha'; i.classList.remove('dentro'); setTimeout(() => i.remove(), 420); } });
    ids.forEach(id => camada(id, caminho(id), daProva(id).z));
    palco.setAttribute('aria-label', 'Modelo com: ' + ids.map(id => `${daProva(id).nome}, ${TECIDOS[tecido[id]][0].toLowerCase()}`).join('; '));
    pecas(); barra();
  }
  function pecas() {
    const l = lista(), n = l.length; pos = ((pos % n) + n) % n;
    q('#prova-pecas').innerHTML = l.map((p, i) => {
      const k = (i - pos + n) % n;
      return `<button type="button" data-peca="${p.id}" class="${k < 4 ? 'lugar' + k : 'fora'}" aria-pressed="${vestidas().includes(p.id)}"><img src="modelo/mini-${p.id}_${tecido[p.id]}.webp" alt="" loading="lazy"><span class="cat">${p.cat}</span><b>${p.nome}</b><span class="pontos">${p.t.map(t => `<i style="${amostra(t)}"></i>`).join('')}</span><span class="mais" aria-hidden="true"></span></button>`;
    }).join('');
    q('.prova-setas').classList.toggle('sem', n <= 4);
  }
  function barra() {
    const p = daProva(foco), n = p.ficha ? medidasDaPeca(p.ficha, 'mulher').length : 0;
    q('#prova-barra').innerHTML = `<img src="modelo/mini-${p.id}_${tecido[p.id]}.webp" alt=""><div class="nome"><b>${p.nome}</b><span>${n ? n + ' medidas' : 'Acessório'}</span></div>
      <div class="cores"><span id="cor-nome">${TECIDOS[tecido[p.id]][0]}</span><div role="group" aria-label="Tecido">${p.t.map(t => `<button type="button" data-tecido="${t}" aria-label="${TECIDOS[t][0]}" aria-pressed="${t === tecido[p.id]}" style="${amostra(t)}"></button>`).join('')}</div></div>
      <button type="button" class="b" data-p="medir">${n ? 'Tirar as medidas' : 'Adicionar cliente'}</button>`;
  }
  function vestir(id) {
    const p = daProva(id), l = p.lugar, tinha = look[l] === id, solto = ['fora', 'cabeca', 'pescoco', 'orelhas'].includes(l);
    if (tinha && solto && foco === id) { delete look[l]; foco = look.vestido || look.cima; return pintar(); }
    look[l] = id; foco = id;
    if (l === 'vestido') { delete look.cima; delete look.baixo; }
    if (l === 'cima') { delete look.vestido; look.baixo ||= 'calcas'; }
    if (l === 'baixo') { delete look.vestido; if (!look.cima) { look.cima = 'top'; } }
    pintar();
  }
  function aoAcaso() {
    const um = a => a[Math.floor(Math.random() * a.length)], de = l => um(PROVA.filter(p => p.lugar === l)).id, antes = JSON.stringify(look);
    do {
      look = Math.random() < .45 ? { vestido: de('vestido') } : { cima: de('cima'), baixo: de('baixo') };
      if (Math.random() < .35) look.fora = de('fora');
      for (const l of ['cabeca', 'pescoco', 'orelhas']) if (Math.random() < .5) look[l] = de(l);
    } while (JSON.stringify(look) === antes);
    /* uma só capulana de cada vez, com o resto liso */
    let estampa = false; const semLiso = id => !daProva(id).t.some(x => TECIDOS[x][1]); for (const id of vestidas().sort((a, b) => semLiso(b) - semLiso(a))) { const t = daProva(id).t, liso = t.filter(x => TECIDOS[x][1]); tecido[id] = um(estampa && liso.length ? liso : t); if (!TECIDOS[tecido[id]][1]) estampa = true; }
    foco = look.vestido || look.cima; pintar();
  }
  raiz.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    const refocar = s => raiz.querySelector(s)?.focus({ preventScroll: true });
    if (d.peca) { const x = q('#prova-pecas').scrollLeft; vestir(d.peca); q('#prova-pecas').scrollLeft = x; refocar(`[data-peca="${d.peca}"]`); }
    else if (d.cat) { cat = d.cat; pos = 0; raiz.querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', x === b)); pecas(); q('#prova-pecas').scrollLeft = 0; }
    else if (d.tecido) { tecido[foco] = d.tecido; pintar(); refocar(`[data-tecido="${d.tecido}"]`); }
    else if (d.p === 'antes') { pos -= 2; pecas(); } else if (d.p === 'depois') { pos += 2; pecas(); }
    else if (d.p === 'sorte') aoAcaso();
    else if (d.p === 'inicio') { PROVA.forEach(p => (tecido[p.id] = p.t[0])); look = inicial(); foco = 'vestido-rodado'; pintar(); }
    else if (d.p === 'medir') { pecaSugerida = daProva(foco).ficha || null; document.dispatchEvent(new CustomEvent('provador:medir')); }
  });
  pintar();
}
