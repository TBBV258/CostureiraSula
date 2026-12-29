/* Ecrãs e interações. Rotas: #inicio, #clientes, #modelos, #copia, #cliente-ID, #ficha-ID */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tela = $('#conteudo'), dlg = $('#dialogo');
/* Dentro de uma moldura (pré-visualização) o navegador bloqueia imprimir e descarregar. */
const emMoldura = window.self !== window.top;
const num = v => (v == null ? '' : String(Math.round(v * 10) / 10).replace('.', ','));
const lerNum = s => { const t = String(s).trim().replace(',', '.'); return t !== '' && /^\d*\.?\d*$/.test(t) && isFinite(+t) ? Math.round(+t * 10) / 10 : null; };
const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const diaLocal = s => (/^\d{4}-\d\d-\d\d$/.test(s) ? new Date(s + 'T00:00') : new Date(s));
const data = s => { const d = diaLocal(s); return isNaN(d) ? '' : d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const opcoes = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${esc(k)}"${String(sel ?? '') === k ? ' selected' : ''}>${esc(v.nome || v)}</option>`).join('');
const CATEGORIAS = { vestidos: 'Vestidos', blusas: 'Blusas', saias: 'Saias', calcas: 'Calças', casacos: 'Casacos', outros: 'Outros' };
const DIFICULDADE = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil', expert: 'Especialista' };
const ESTADO = { rascunho: 'Rascunho', testado: 'Testado', finalizado: 'Finalizado' };
let ativa = null, todas = false, vestida = false, palco = null, fitaFicha = null, guiaPalco = null, busca = '', filtro = { q: '', category: '', difficulty: '', status: '' }, relogio;

/* ---------- avisos e gravação ---------- */
function avisar(msg, desfazer) {
  const a = $('#aviso'); clearTimeout(relogio); a.textContent = '';
  const s = document.createElement('span'); s.textContent = msg; a.append(s);
  if (desfazer) { const b = document.createElement('button'); b.type = 'button'; b.className = 'texto'; b.textContent = 'Desfazer'; b.onclick = () => { a.textContent = ''; desfazer(); }; a.append(b); }
  relogio = setTimeout(() => (a.textContent = ''), desfazer ? 9000 : 3500);
}
function gravar(tipo) {
  if (guardar(tipo)) return true;
  avisar('Não foi possível guardar. O espaço do navegador pode estar cheio: apague fotografias de modelos antigos.');
  return false;
}
function apagar(tipos, msg, depois) {
  const antes = Object.fromEntries(Object.keys(tipos).map(t => [t, Dados[t]]));
  for (const t in tipos) { Dados[t] = Dados[t].filter(x => !tipos[t](x)); gravar(t); }
  depois();
  avisar(msg, () => { for (const t in antes) { Dados[t] = antes[t]; gravar(t); } mostrar(); });
}
const ir = h => { if (location.hash === '#' + h) mostrar(); else location.hash = h; };

/* ---------- clientes ---------- */
function prazo(f) {
  if (!f || !f.entrega || f.entregue) return '';
  const h = new Date(); h.setHours(0, 0, 0, 0);
  const d = Math.round((diaLocal(f.entrega) - h) / 864e5);
  const t = d < 0 ? `Atrasado ${plural(-d, 'dia', 'dias')}` : d === 0 ? 'Entrega hoje' : d === 1 ? 'Entrega amanhã' : `Entrega ${data(f.entrega)}`;
  return `<span class="marcador${d > 7 ? ' calmo' : ''}">${t}</span>`;
}
const proxima = c => fichasDe(c.id).filter(f => f.entrega && !f.entregue).sort((a, b) => a.entrega.localeCompare(b.entrega))[0];

function linhasClientes() {
  const q = semAcento(busca), fim = c => proxima(c)?.entrega || '9999';
  const l = Dados.clientes.filter(c => semAcento([c.name, c.phone, c.email].join(' ')).includes(q)).sort((a, b) => fim(a).localeCompare(fim(b)) || a.name.localeCompare(b.name, 'pt'));
  if (!l.length) return '<li style="padding:20px 8px">Nenhum cliente com esse nome ou telefone.</li>';
  return l.map(c => { const fs = fichasDe(c.id); return `<li><a href="#cliente-${c.id}"><span class="quem"><span class="icone">${Manequim.icone(fs[0]?.peca || 'completo')}</span><b>${esc(c.name)}</b></span><span>${esc(c.phone) || '<span class="nota">Sem telefone</span>'}</span><span class="nota">${fs.length ? `${esc(fs[0].name)}, medido a ${data(fs[0].createdAt)}` : 'Ainda sem medidas'}</span><span class="prazo">${prazo(proxima(c))}</span></a></li>`; }).join('');
}

function verClientes() {
  const orfas = Dados.fichas.filter(f => !cliente(f.clientId));
  if (!Dados.clientes.length) {
    tela.innerHTML = `<section class="azul abertura alta"><div><h1>Ainda não há clientes</h1><p>Adicione a primeira pessoa e comece logo a tirar medidas.</p>
      <div class="acoes"><button class="b" data-ac="novo-cliente">Adicionar cliente</button><button class="b vazio" data-ac="exemplo">Ver com um exemplo</button></div></div>
      <div class="figura">${Manequim.svg({ figura: 'mulher', peca: 'vestido', ativa: 'waist' })}</div></section>${orfas.length ? `<div class="miolo">${blocoOrfas(orfas)}</div>` : ''}`;
    return;
  }
  tela.innerHTML = `<section class="azul abertura"><div><h1>Clientes</h1>
    <label for="busca" class="campo" style="width:100%">Procurar por nome ou telefone<input id="busca" class="busca" type="search" value="${esc(busca)}" autocomplete="off"></label>
    <button class="b" data-ac="novo-cliente">Adicionar cliente</button></div>
    <div class="figura">${Manequim.svg({ figura: 'mulher', peca: 'saia', ativa: 'waist', cy: 235, perto: true })}</div></section>
    <div class="miolo"><section><div class="cabeca" style="margin-bottom:12px"><h2>${plural(Dados.clientes.length, 'cliente', 'clientes')}</h2><p class="nota">Primeiro quem tem entrega mais próxima</p></div><ul class="lista" id="lista">${linhasClientes()}</ul></section>${orfas.length ? blocoOrfas(orfas) : ''}</div>`;
}
const blocoOrfas = l => `<section class="orfas"><h2>Fichas sem cliente</h2><p class="nota">Medidas guardadas na versão antiga ou de clientes apagados. Escolha de quem são.</p>${l.map(f => `<div><a href="#ficha-${f.id}">${esc(f.name)}, ${data(f.createdAt)}</a><select data-orfa="${f.id}" aria-label="Cliente da ficha ${esc(f.name)}"><option value="">Escolher cliente</option>${Dados.clientes.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}<option value="novo">Criar cliente com este nome</option></select></div>`).join('')}</section>`;

function formCliente(c) {
  abrir(`<h2 id="dlg-titulo">${c ? 'Editar cliente' : 'Novo cliente'}</h2>
    <label class="campo">Nome<input name="name" required maxlength="80" autocomplete="off" value="${esc(c?.name)}"></label>
    <div class="dois"><label class="campo">Telefone<input name="phone" type="tel" autocomplete="off" value="${esc(c?.phone)}"></label><label class="campo">E-mail<input name="email" type="email" autocomplete="off" value="${esc(c?.email)}"></label></div>
    <fieldset class="opcoes"><legend>Figura</legend>${Object.entries(FIGURAS).map(([k, n]) => `<label><input type="radio" name="figura" value="${k}"${(c?.figura || 'mulher') === k ? ' checked' : ''}>${n}</label>`).join('')}</fieldset>
    <label class="campo">Observações<textarea name="notes" placeholder="Preferências, postura, um ombro mais alto…">${esc(c?.notes)}</textarea></label>
    <div class="acoes"><button class="b">${c ? 'Guardar cliente' : 'Adicionar cliente'}</button><button class="b vazio" type="button" data-ac="fechar">Cancelar</button></div>${c ? '<button class="b perigo" type="button" data-ac="apagar-cliente" data-id="' + c.id + '" style="justify-self:start">Apagar cliente e fichas</button>' : ''}`, v => {
    v.name = v.name.trim(); if (!v.name) return 'Escreva o nome do cliente.';
    if (c) { Object.assign(c, v, { updatedAt: agora() }); gravar('clientes'); mostrar(); return; }
    const n = arrumar.clientes({ ...v, id: novoId() }); Dados.clientes.push(n); gravar('clientes'); novaFicha(n.id);
  });
}

/* ---------- ficha de medidas ---------- */
function novaFicha(cid) {
  const ant = fichasDe(cid)[0];
  abrir(`<h2 id="dlg-titulo">Nova ficha para ${esc(cliente(cid).name)}</h2>
    <fieldset class="opcoes escolha"><legend>O que vai costurar?</legend>${Object.entries(PECAS).map(([k, p], i) => `<label><input type="radio" name="peca" value="${k}"${(pecaSugerida ? k === pecaSugerida : !i) ? ' checked' : ''}><span class="icone">${Manequim.icone(k)}</span>${p.nome}</label>`).join('')}</fieldset>
    <label class="campo">Nome da ficha<input name="name" maxlength="80" autocomplete="off" placeholder="Ex.: vestido para o casamento da irmã"></label>
    <label class="campo">Data de entrega<input name="entrega" type="date"></label>
    ${ant ? `<label class="ver"><input type="checkbox" name="copiar" checked>Começar com as medidas de ${data(ant.createdAt)}</label>` : ''}
    <div class="acoes"><button class="b">Tirar medidas</button><button class="b vazio" type="button" data-ac="fechar">Agora não</button></div>`, v => {
    const f = arrumar.fichas({ id: novoId(), clientId: cid, peca: v.peca, name: v.name.trim() || PECAS[v.peca].nome, entrega: v.entrega, measurements: v.copiar ? { ...ant.measurements } : {}, ease: {} });
    Dados.fichas.push(f); gravar('fichas'); pecaSugerida = null; ativa = null; todas = false; vestida = false; ir('ficha-' + f.id);
  }, () => { if (location.hash !== '#cliente-' + cid && !/^#ficha/.test(location.hash)) ir('cliente-' + cid); });
}

const figuraDe = f => cliente(f.clientId)?.figura || 'mulher';
const chavesVisiveis = f => (todas ? Object.keys(MEDIDAS) : medidasDaPeca(f.peca, figuraDe(f)));
const corte = (f, k) => { const e = folgaDe(k, figuraDe(f)), v = f.measurements[k]; return v ? v + (e ? f.ease[e] || 0 : 0) : null; };
const ajusteDe = f => Object.keys(AJUSTES).find(a => Object.entries(AJUSTES[a].v).every(([k, v]) => (f.ease[k] || 0) === v)) || '';

function estadoMedida(f, k) {
  const v = f.measurements[k], m = MEDIDAS[k], ant = medidaAnterior(f, k);
  let dif = '';
  if (v && ant) { const d = Math.round((v - ant.valor) * 10) / 10; dif = d ? `${d > 0 ? '+' : '−'}${num(Math.abs(d))} cm desde ${data(ant.data)}` : `Igual a ${data(ant.data)}`; }
  else if (ant) dif = `${num(ant.valor)} cm a ${data(ant.data)}`;
  const erro = v && (v < m.min || v > m.max) ? `Confirme esta medida: o habitual fica entre ${m.min} e ${m.max} cm.` : '';
  return { dif, erro };
}
function linhaMedida(f, k) {
  const fig = figuraDe(f), e = folgaDe(k, fig), s = estadoMedida(f, k);
  return `<div class="med" data-linha="${k}"><label for="m-${k}">${nomeMedida(k, fig)}<span class="dif">${s.dif}</span></label>
    <div class="cm"><input id="m-${k}" data-m="${k}" inputmode="decimal" autocomplete="off" enterkeyhint="next" value="${num(f.measurements[k])}"></div>
    <div class="folga">${e ? `<span>folga</span><input data-e="${e}" aria-label="Folga: ${nomeMedida(k, fig)}" inputmode="decimal" autocomplete="off" value="${num(f.ease[e] || 0)}"><b data-corte="${k}">${corte(f, k) ? '= ' + num(corte(f, k)) : ''}</b>` : ''}</div>
    <p class="erro"${s.erro ? '' : ' hidden'}>${s.erro}</p></div>`;
}

function verFicha(f) {
  const c = cliente(f.clientId), chaves = chavesVisiveis(f), fig = figuraDe(f);
  if (!chaves.includes(ativa)) ativa = chaves.find(k => !f.measurements[k]) || chaves[0];
  const extra = Object.keys(f.measurements).filter(k => MEDIDAS[k] && !chaves.includes(k)).length;
  const aj = ajusteDe(f), temFolga = chaves.some(k => folgaDe(k, fig));
  tela.innerHTML = `<div class="ficha"><aside class="painel azul" aria-label="Onde medir"><div class="figura" id="fig"></div><span class="vista" id="vista"></span>${f.peca === 'completo' ? '' : '<button type="button" class="vestir" data-ac="vestir" aria-pressed="false">Vestir a peça</button>'}<div class="agora" id="agora"></div><div class="fita" id="fita" aria-hidden="true"></div></aside>
  <div class="folha">
    <div><a class="volta" href="#clientes">Todos os clientes</a><div class="cabeca" style="margin-top:8px"><h1>${c ? esc(c.name) : esc(f.name)}</h1>${c ? `<button class="texto" data-ac="editar-cliente" data-id="${c.id}">Editar cliente</button>` : ''}</div>${c ? contactos(c) : ''}</div>
    ${c ? abas(c, f.id) : ''}
    <details class="dados"><summary><span id="resumo">${resumo(f)}</span><span class="mudar">Alterar</span></summary><div class="dois">
      <label class="campo">Nome da ficha<input data-f="name" maxlength="80" value="${esc(f.name)}"></label>
      <label class="campo">Peça<select data-f="peca">${opcoes(PECAS, f.peca)}</select></label>
      <label class="campo">Data de entrega<input type="date" data-f="entrega" value="${esc(f.entrega)}"></label>
      <label class="campo">Modelo<select data-f="modeloId"><option value="">Nenhum</option>${Dados.modelos.map(m => `<option value="${m.id}"${m.id === f.modeloId ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
      <label class="ver"><input type="checkbox" data-f="entregue"${f.entregue ? ' checked' : ''}>Já foi entregue</label>
    </div></details>
    <section class="avanco"><div><p id="avanco-txt"></p><div class="regua"><i id="avanco"></i></div></div><button class="b" data-ac="guia" id="btn-guia">Medir passo a passo</button></section>
    ${temFolga ? `<fieldset class="opcoes"><legend>Como deve assentar?</legend>${Object.entries(AJUSTES).map(([k, a]) => `<label><input type="radio" name="ajuste" value="${k}"${aj === k ? ' checked' : ''}>${a.nome}</label>`).join('')}<p class="nota" style="flex-basis:100%;margin-top:8px">Preenche as folgas com um ponto de partida. A seguir ao sinal = está a medida para cortar, sem margens de costura.</p></fieldset>` : ''}
    <div id="medidas" style="display:grid;gap:26px">${Object.entries(GRUPOS).map(([g, n]) => { const l = chaves.filter(k => MEDIDAS[k].grupo === g); return l.length ? `<section class="grupo" data-grupo="${g}"><h3>${n}<small></small></h3>${l.map(k => linhaMedida(f, k)).join('')}</section>` : ''; }).join('')}</div>
    ${f.peca !== 'completo' ? `<button class="texto" data-ac="todas" style="justify-self:start">${todas ? 'Mostrar só as medidas desta peça' : 'Mostrar todas as medidas' + (extra ? ` (mais ${extra} ${extra === 1 ? 'guardada' : 'guardadas'})` : '')}</button>` : ''}
    ${evolucao(f)}
    <label class="campo">Notas da peça<textarea data-f="notas" placeholder="Tecido, fecho, forro, alterações na prova…">${esc(f.notas)}</textarea></label>
    <div class="acoes">${emMoldura ? '' : '<button class="b" data-ac="imprimir">Imprimir ou guardar em PDF</button>'}<button class="b${emMoldura ? '' : ' vazio'}" data-ac="copiar">Copiar ficha</button><button class="b perigo" data-ac="apagar-ficha">Apagar ficha</button></div>
  </div></div>`;
  palco = criarPalco($('#fig'));
  fitaFicha = criarFita($('#fita'), () => f.measurements[ativa] || tipico(ativa, figuraDe(f)), v => { medir(f, ativa, v); $('#m-' + ativa).value = num(v); });
  contar(f); desenhar(f);
}
const resumo = f => `<b>${esc(f.name)}</b><small>${[PECAS[f.peca].nome !== f.name && PECAS[f.peca].nome, f.entregue ? 'entregue' : f.entrega ? 'entrega ' + data(f.entrega) : 'sem data de entrega', modelo(f.modeloId) && 'modelo ' + esc(modelo(f.modeloId).name)].filter(Boolean).join(', ')}</small>`;
/* Medidas do mesmo cliente ao longo do tempo. */
function evolucao(f) {
  const fs = f.clientId == null ? [] : fichasDe(f.clientId).slice(0, 4).reverse();
  const l = Object.keys(MEDIDAS).filter(k => fs.filter(x => x.measurements[k]).length > 1); if (!l.length) return '';
  return `<details class="dados"><summary><span><b>Evolução das medidas</b><small>${plural(l.length, 'medida repetida', 'medidas repetidas')} em ${fs.length} fichas</small></span><span class="mudar">Ver</span></summary><div class="rolar"><table><thead><tr><th>Medida</th>${fs.map(x => `<th>${data(x.createdAt)}</th>`).join('')}<th>Mudança</th></tr></thead><tbody>${l.map(k => { const v = fs.map(x => x.measurements[k]), t = v.filter(Boolean), d = Math.round((t.at(-1) - t[0]) * 10) / 10; return `<tr><td>${nomeMedida(k, figuraDe(f))}</td>${v.map(x => `<td>${num(x)}</td>`).join('')}<td><b>${d ? (d > 0 ? '+' : '−') + num(Math.abs(d)) : 'igual'}</b></td></tr>`; }).join('')}</tbody></table></div></details>`;
}
function contactos(c) {
  const n = c.phone.replace(/\D/g, ''), wa = n.length === 9 && n[0] === '8' ? '258' + n : n;
  return `<div class="contactos">${c.phone ? `<span>${esc(c.phone)}</span>` : ''}${wa.length >= 9 ? `<a href="https://wa.me/${wa}" target="_blank" rel="noopener">Abrir WhatsApp</a>` : ''}${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}</div>${c.notes ? `<p style="margin-top:8px;white-space:pre-line">${esc(c.notes)}</p>` : ''}`;
}
const abas = (c, id) => `<nav class="abas" aria-label="Fichas do cliente">${fichasDe(c.id).map(x => `<a href="#ficha-${x.id}"${x.id === id ? ' aria-current="page"' : ''}>${esc(x.name)}<small>${data(x.createdAt)}</small></a>`).join('')}<button data-ac="nova-ficha" data-id="${c.id}">Nova ficha</button></nav>`;

const pequeno = matchMedia('(max-width:860px)');
function contar(f) {
  const ch = medidasDaPeca(f.peca, figuraDe(f)), feitas = ch.filter(k => f.measurements[k]).length;
  $('#avanco').style.width = feitas / ch.length * 100 + '%'; $('#avanco-txt').textContent = feitas === ch.length ? 'Todas as medidas tiradas' : `${feitas} de ${ch.length} medidas tiradas`;
  $('#btn-guia').textContent = feitas === ch.length ? 'Rever passo a passo' : feitas ? 'Continuar a medir' : 'Medir passo a passo'; $('#btn-guia').classList.toggle('vazio', feitas === ch.length);
  $$('[data-grupo]').forEach(s => { const l = $$('[data-m]', s), n = l.filter(i => f.measurements[i.dataset.m]).length; $('small', s).textContent = n === l.length ? 'Completo' : `${n} de ${l.length}`; });
}
function desenhar(f, rapido) {
  const fig = figuraDe(f), v = f.measurements[ativa], b = $('.vestir'), veste = vestida && f.peca !== 'completo', perto = pequeno.matches && !veste;
  palco.mostrar({ medidas: f.measurements, figura: fig, ativa, visiveis: perto || veste ? [] : chavesVisiveis(f), perto, peca: veste ? f.peca : null, folga: f.ease }, rapido);
  $('#vista').textContent = MEDIDAS[ativa].costas ? 'Costas' : 'Frente';
  if (b) { b.setAttribute('aria-pressed', veste); b.textContent = veste ? 'Ver o corpo' : 'Vestir a peça'; }
  $('#agora').innerHTML = `<h2>${nomeMedida(ativa, fig)} <output>${v ? num(v) + ' cm' : 'por medir'}</output></h2><p>${MEDIDAS[ativa].dica}</p>`;
  fitaFicha.por(v || tipico(ativa, fig));
  $$('.med').forEach(l => l.classList.toggle('ativa', l.dataset.linha === ativa));
}
function ativar(f, k, focar) {
  ativa = k; vestida = false; desenhar(f);
  if (focar) { const i = $('#m-' + k); if (i) { i.focus({ preventScroll: true }); i.select(); i.closest('.med').scrollIntoView({ block: 'nearest' }); } }
}
function medir(f, k, v) {
  if (v) f.measurements[k] = v; else delete f.measurements[k];
  f.updatedAt = agora(); gravar('fichas');
  const l = $(`[data-linha="${k}"]`), s = estadoMedida(f, k), e = $('.erro', l), b = $('[data-corte]', l);
  $('.dif', l).textContent = s.dif; e.textContent = s.erro; e.hidden = !s.erro;
  if (b) b.textContent = corte(f, k) ? '= ' + num(corte(f, k)) : '';
  contar(f); desenhar(f, !!$('#fita.presa'));
}

/* ---------- medir passo a passo ---------- */
const guia = $('#guia');
function abrirGuia(f) {
  const fig = figuraDe(f), ch = medidasDaPeca(f.peca, fig); let i = ch.findIndex(k => !f.measurements[k]), fita; if (i < 0) i = 0;
  guia.innerHTML = `<div class="guia"><header><p id="g-conta"></p><div class="regua"><i id="g-barra"></i></div><button type="button" class="texto" data-g="sair">Fechar</button></header>
    <div class="figura" id="g-fig"></div>
    <form><label for="g-valor" id="g-nome"></label><p id="g-dica"></p><div class="g-num"><button type="button" data-g="menos" aria-label="Menos meio centímetro">−</button><input id="g-valor" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-describedby="g-dica"><span>cm</span><button type="button" data-g="mais" aria-label="Mais meio centímetro">+</button></div><p class="g-nota" id="g-nota" aria-live="polite"></p>
    <div class="g-nav"><button type="button" class="b vazio" data-g="antes">Anterior</button><button class="b" id="g-seg"></button></div></form>
    <div class="fita" id="g-fita" aria-hidden="true"></div></div>`;
  guiaPalco = criarPalco($('#g-fig')); const ent = $('#g-valor'), k = () => ch[i], val = () => f.measurements[k()] || tipico(k(), fig);
  const nota = () => { const s = estadoMedida(f, k()); $('#g-nota').textContent = s.erro || s.dif; $('#g-nota').classList.toggle('erro', !!s.erro); $('#g-seg').textContent = i === ch.length - 1 ? 'Terminar' : f.measurements[k()] ? 'Seguinte' : 'Saltar'; };
  const pintar = rapido => guiaPalco.mostrar({ medidas: f.measurements, figura: fig, ativa: k(), perto: true }, rapido);
  const por = (v, texto) => { medir(f, k(), v); const l = $('#m-' + k()); if (l) l.value = num(v); if (!texto) ent.value = num(v); fita.por(val()); pintar(!!$('#g-fita.presa')); nota(); };
  const passo = () => {
    $('#g-conta').textContent = `${i + 1} de ${ch.length}`; $('#g-barra').style.width = (i + 1) / ch.length * 100 + '%'; $('#g-nome').textContent = nomeMedida(k(), fig); $('#g-dica').textContent = MEDIDAS[k()].dica;
    ent.value = num(f.measurements[k()]); $('[data-g=antes]').disabled = !i; fita ? fita.por(val()) : (fita = criarFita($('#g-fita'), val, v => por(v))); pintar(); nota(); ent.focus({ preventScroll: true }); ent.select();
  };
  ent.oninput = () => { const v = lerNum(ent.value); if (v == null && ent.value.trim()) return; por(v, true); };
  $('form', guia).onsubmit = e => { e.preventDefault(); if (i < ch.length - 1) { i++; passo(); } else guia.close(); };
  guia.onclick = e => { const a = e.target.closest('[data-g]')?.dataset.g; if (a === 'sair') guia.close(); if (a === 'antes' && i) { i--; passo(); } if (a === 'mais' || a === 'menos') por(Math.max(.5, Math.round((val() + (a === 'mais' ? .5 : -.5)) * 10) / 10)); };
  guia.onclose = () => { const falta = ch.filter(x => !f.measurements[x]).length; ativa = k(); vestida = !falta; guia.innerHTML = ''; verFicha(f); $('#btn-guia').focus({ preventScroll: true }); avisar(falta ? `Guardado. ${falta === 1 ? 'Falta 1 medida' : 'Faltam ' + falta + ' medidas'}.` : 'Ficha completa. A peça está vestida na figura.'); };
  guia.showModal(); passo();
}
function verCliente(c) {
  const fs = fichasDe(c.id);
  if (fs.length) { history.replaceState(null, '', '#ficha-' + fs[0].id); return verFicha(fs[0]); }
  tela.innerHTML = `<section class="azul abertura alta"><div><a class="volta" href="#clientes">Todos os clientes</a><h1>${esc(c.name)}</h1>${contactos(c).replace('class="contactos"', 'class="contactos" style="color:inherit"')}<p>Ainda não há medidas. Escolha a peça para começar.</p>
    <div class="acoes"><button class="b" data-ac="nova-ficha" data-id="${c.id}">Tirar medidas</button><button class="b vazio" data-ac="editar-cliente" data-id="${c.id}">Editar cliente</button></div></div><div class="figura">${Manequim.svg({ figura: c.figura, peca: c.figura === 'mulher' ? 'vestido' : 'blusa', ativa: 'waist' })}</div></section>`;
}

function linhasFicha(f) { const fig = figuraDe(f); return Object.keys(MEDIDAS).filter(k => f.measurements[k]).map(k => { const e = folgaDe(k, fig); return { k, nome: nomeMedida(k, fig), v: f.measurements[k], e: e ? f.ease[e] || 0 : 0, c: corte(f, k) }; }); }
function textoFicha(f) {
  const c = cliente(f.clientId);
  return [`${c ? c.name + ': ' : ''}${f.name}`, `${PECAS[f.peca].nome}, medidas de ${data(f.createdAt)}`, f.entrega && `Entrega: ${data(f.entrega)}`, '', ...linhasFicha(f).map(l => `${l.nome}: ${num(l.v)} cm${l.e ? ` (corte ${num(l.c)} cm)` : ''}`), f.notas && `\nNotas: ${f.notas}`].filter(x => x !== '' && x || x === '').join('\n');
}
function imprimir(f) {
  const c = cliente(f.clientId), m = modelo(f.modeloId);
  $('#impressao').innerHTML = `<header><div><h1>${esc(c?.name || f.name)}</h1><p>${c ? esc(f.name) + '. ' : ''}${PECAS[f.peca].nome}${m ? ', modelo ' + esc(m.name) : ''}</p><p>Medidas de ${data(f.createdAt)}${f.entrega ? '. Entrega: ' + data(f.entrega) : ''}${c?.phone ? '. Tel. ' + esc(c.phone) : ''}</p></div><img src="logo.png" alt=""></header>
    <table><thead><tr><th>Medida</th><th>Corpo</th><th>Folga</th><th>Corte</th></tr></thead><tbody>${linhasFicha(f).map(l => `<tr><td>${l.nome}</td><td>${num(l.v)}</td><td>${l.e ? num(l.e) : ''}</td><td><b>${num(l.c)}</b></td></tr>`).join('')}</tbody></table>
    <div><div class="figura">${Manequim.svg({ medidas: f.measurements, figura: figuraDe(f) })}</div><p>Valores em cm, sem margens de costura.</p></div>${f.notas || c?.notes ? `<p style="grid-column:1/-1;white-space:pre-line">${esc([f.notas, c?.notes].filter(Boolean).join('\n'))}</p>` : ''}`;
  window.print();
}

/* ---------- modelos ---------- */
const PECA_CAT = { vestidos: 'vestido', blusas: 'blusa', saias: 'saia', calcas: 'calcas', casacos: 'casaco' };
function grelhaModelos() {
  const q = semAcento(filtro.q);
  const l = Dados.modelos.filter(m => semAcento([m.name, m.description, m.notes].join(' ')).includes(q) && ['category', 'difficulty', 'status'].every(k => !filtro[k] || m[k] === filtro[k])).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!l.length) return '<p>Nenhum modelo com estes filtros.</p>';
  return l.map(m => `<button data-ac="editar-modelo" data-id="${m.id}"><span class="foto">${m.imageUrl ? `<img src="${esc(m.imageUrl)}" alt="">` : `<span class="figura">${Manequim.icone(PECA_CAT[m.category] || 'completo')}</span>`}</span><b>${esc(m.name)}</b><span class="nota">${esc(CATEGORIAS[m.category] || m.category)}, ${esc((DIFICULDADE[m.difficulty] || m.difficulty).toLowerCase())}, ${esc((ESTADO[m.status] || m.status).toLowerCase())}</span></button>`).join('');
}
function verModelos() {
  tela.innerHTML = `<section class="azul"><div class="miolo" style="padding-bottom:36px;gap:18px"><div class="cabeca"><h1>Modelos</h1><button class="b" data-ac="novo-modelo">Adicionar modelo</button></div>
    ${Dados.modelos.length ? `<div class="filtros"><input type="search" data-filtro="q" aria-label="Procurar modelos" placeholder="Procurar modelos" value="${esc(filtro.q)}" style="color:var(--tinta)">${[['category', 'Categorias', CATEGORIAS], ['difficulty', 'Dificuldades', DIFICULDADE], ['status', 'Estados', ESTADO]].map(([k, n, o]) => `<select data-filtro="${k}" aria-label="${n}" style="color:var(--tinta)"><option value="">${n}: todas</option>`.replace('Estados: todas', 'Estados: todos') + opcoes(o, filtro[k]) + '</select>').join('')}</div>` : '<p style="max-width:52ch;font-size:18px">Guarde aqui os moldes e as peças que costuma fazer, com fotografia e notas. Depois pode ligá-los à ficha de um cliente.</p>'}</div></section>
    <div class="miolo">${Dados.modelos.length ? `<div class="modelos" id="grelha">${grelhaModelos()}</div>` : ''}</div>`;
}
function reduzir(ficheiro) {
  return new Promise((ok, mal) => {
    const u = URL.createObjectURL(ficheiro), i = new Image();
    i.onload = () => { const e = Math.min(1, 800 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, i.width * e); c.height = Math.max(1, i.height * e); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .78)); };
    i.onerror = () => { URL.revokeObjectURL(u); mal(); }; i.src = u;
  });
}
function formModelo(m) {
  abrir(`<h2 id="dlg-titulo">${m ? 'Editar modelo' : 'Novo modelo'}</h2>
    <label class="campo">Nome<input name="name" required maxlength="80" autocomplete="off" value="${esc(m?.name)}"></label>
    <label class="campo">Categoria<select name="category">${opcoes(CATEGORIAS, m?.category)}</select></label>
    <div class="dois"><label class="campo">Dificuldade<select name="difficulty">${opcoes(DIFICULDADE, m?.difficulty)}</select></label><label class="campo">Estado<select name="status">${opcoes(ESTADO, m?.status)}</select></label></div>
    <label class="campo">Fotografia<input name="foto" type="file" accept="image/*"></label>
    ${m?.imageUrl ? `<img src="${esc(m.imageUrl)}" alt="Fotografia atual" style="max-height:180px;max-width:100%;justify-self:start"><label class="ver"><input type="checkbox" name="semFoto">Retirar fotografia</label>` : ''}
    <label class="campo">Descrição<textarea name="description">${esc(m?.description)}</textarea></label>
    <label class="campo">Materiais e instruções<textarea name="notes">${esc(m?.notes)}</textarea></label>
    <div class="acoes"><button class="b">${m ? 'Guardar modelo' : 'Adicionar modelo'}</button><button class="b vazio" type="button" data-ac="fechar">Cancelar</button></div>${m ? `<button class="b perigo" type="button" data-ac="apagar-modelo" data-id="${m.id}" style="justify-self:start">Apagar modelo</button>` : ''}`, async v => {
    v.name = v.name.trim(); if (!v.name) return 'Escreva o nome do modelo.';
    const { foto, semFoto, ...d } = v; d.imageUrl = semFoto ? '' : m?.imageUrl || '';
    if (foto && foto.size) try { d.imageUrl = await reduzir(foto); } catch { return 'Não foi possível abrir essa imagem. Use JPG, PNG ou WebP.'; }
    const antes = Dados.modelos;
    Dados.modelos = m ? antes.map(x => (x.id === m.id ? { ...x, ...d, updatedAt: agora() } : x)) : [...antes, arrumar.modelos({ ...d, id: novoId() })];
    if (!guardar('modelos')) { Dados.modelos = antes; return 'Não há espaço para guardar este modelo. Apague fotografias antigas e tente de novo.'; }
    mostrar();
  });
}

/* ---------- cópia de segurança ---------- */
function verCopia() {
  tela.innerHTML = `<section class="azul"><div class="miolo" style="padding-bottom:40px;gap:16px"><h1>Cópia de segurança</h1><p style="max-width:56ch;font-size:18px">As fichas ficam só neste navegador e neste aparelho. Se limpar os dados do navegador ou trocar de telefone, só a cópia as traz de volta.</p>
    <div class="acoes">${emMoldura ? '<button class="b" data-ac="copiar-dados">Copiar os dados</button>' : '<button class="b" data-ac="descarregar">Descarregar cópia</button>'}</div></div></section>
    <div class="miolo"><section style="display:grid;gap:12px;max-width:560px"><h2>Restaurar uma cópia</h2><p class="nota">Junta o conteúdo do ficheiro ao que já existe. Fichas iguais são substituídas pelas do ficheiro.</p><label class="campo">Ficheiro da cópia (.json)<input type="file" id="restaurar" accept=".json,application/json"></label></section>
    <p>${plural(Dados.clientes.length, 'cliente', 'clientes')}, ${plural(Dados.fichas.length, 'ficha', 'fichas')} e ${plural(Dados.modelos.length, 'modelo', 'modelos')} neste aparelho.</p></div>`;
}
function descarregar() {
  const u = URL.createObjectURL(new Blob([copiaDeSeguranca()], { type: 'application/json' })), a = document.createElement('a'), d = new Date();
  a.href = u; a.download = `costureira-sula-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
}
const copiar = (t, msg) => (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => avisar(msg), () => avisar('O navegador não deixou copiar.'));

/* ---------- janela de formulário ---------- */
let aoCancelar = null;
function abrir(html, enviar, cancelar) {
  dlg.innerHTML = `<form novalidate>${html}</form>`; aoCancelar = cancelar || null;
  const form = $('form', dlg);
  form.onsubmit = async e => {
    e.preventDefault(); $('.erro', form)?.remove();
    const mau = $$('input', form).find(i => !i.checkValidity());
    const erro = mau ? (mau.type === 'email' ? 'Confirme o e-mail: falta o @ ou o domínio.' : 'Preencha o nome.') : null;
    const antes = aoCancelar; aoCancelar = null;
    const r = erro || (await enviar(Object.fromEntries(new FormData(form))));
    if (typeof r === 'string') { aoCancelar = antes; const p = document.createElement('p'); p.className = 'erro'; p.setAttribute('role', 'alert'); p.textContent = r; $('.acoes', form).before(p); (mau || $('input', form)).focus(); }
    else if ($('form', dlg) === form) dlg.close();
  };
  if (!dlg.open) dlg.showModal();
  $('input:not([type=radio])', form)?.focus();
}
dlg.addEventListener('close', () => { const f = aoCancelar; aoCancelar = null; f?.(); });
dlg.addEventListener('mousedown', e => { if (e.target === dlg) dlg.close(); });

function exemplo() {
  const c = arrumar.clientes({ id: novoId(), name: 'Amélia (exemplo)', phone: '84 000 0000', notes: 'Ombro direito um pouco mais baixo.' });
  const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; }, iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const m = { neck: 37, shoulder: 12.5, chest: 91, bust: 96, ribCage: 80, bustSpan: 19, neckToBustApex: 27, backWidth: 36, armscyeDepth: 20.5, frontNeckToWaist: 37, backNeckToWaist: 41, waist: 76, topHip: 94, hip: 106, waistToHip: 20 };
  const v1 = arrumar.fichas({ id: novoId(), clientId: c.id, name: 'Saia de capulana', peca: 'saia', measurements: { waist: 74, topHip: 93, hip: 105, waistToHip: 20, skirtLength: 65 }, ease: AJUSTES.justo.v, entregue: true, entrega: iso(dia(-75)), createdAt: dia(-90).toISOString() });
  const v2 = arrumar.fichas({ id: novoId(), clientId: c.id, name: 'Vestido de cerimónia', peca: 'vestido', measurements: m, ease: AJUSTES.justo.v, entrega: iso(dia(6)), notas: 'Fecho invisível atrás. Forro até ao joelho.' });
  Dados.clientes.push(c); Dados.fichas.push(v1, v2); gravar('clientes'); gravar('fichas'); ativa = 'waist'; ir('ficha-' + v2.id);
}

/* ---------- eventos ---------- */
const fichaAtual = () => ficha(+(location.hash.match(/^#ficha-(\d+)$/) || [])[1]);
document.addEventListener('click', e => {
  const l = e.target.closest('[data-medida]'); if (l && fichaAtual()) return ativar(fichaAtual(), l.dataset.medida, true);
  const b = e.target.closest('[data-ac]'); if (!b) return;
  const id = +b.dataset.id, f = fichaAtual();
  ({
    'fechar': () => dlg.close(), 'novo-cliente': () => { pecaSugerida = null; formCliente(); }, 'editar-cliente': () => formCliente(cliente(id)), 'exemplo': exemplo, 'nova-ficha': () => novaFicha(id),
    'apagar-cliente': () => { const n = cliente(id).name; dlg.close(); apagar({ clientes: x => x.id === id, fichas: x => x.clientId === id }, `${n} apagado.`, () => ir('clientes')); },
    'apagar-ficha': () => { const c = f.clientId; apagar({ fichas: x => x.id === f.id }, `Ficha «${f.name}» apagada.`, () => ir(cliente(c) ? 'cliente-' + c : 'clientes')); },
    'todas': () => { todas = !todas; verFicha(f); }, 'guia': () => abrirGuia(f), 'vestir': () => { vestida = !vestida; desenhar(f); }, 'imprimir': () => imprimir(f), 'copiar': () => copiar(textoFicha(f), 'Ficha copiada. Cole no WhatsApp ou num documento.'),
    'novo-modelo': () => formModelo(), 'editar-modelo': () => formModelo(modelo(id)), 'apagar-modelo': () => { const n = modelo(id).name; dlg.close(); apagar({ modelos: x => x.id === id }, `Modelo «${n}» apagado.`, mostrar); },
    'descarregar': descarregar, 'copiar-dados': () => copiar(copiaDeSeguranca(), 'Dados copiados. Cole num ficheiro .json para guardar.')
  })[b.dataset.ac]?.();
});
tela.addEventListener('focusin', e => { const k = e.target.dataset?.m; if (k && k !== ativa) ativar(fichaAtual(), k); });
tela.addEventListener('input', e => {
  const t = e.target, d = t.dataset, f = fichaAtual();
  if (t.id === 'busca') { busca = t.value; $('#lista').innerHTML = linhasClientes(); }
  else if (d.filtro) { filtro[d.filtro] = t.value; $('#grelha').innerHTML = grelhaModelos(); }
  else if (!f) return;
  else if (d.m) { const v = lerNum(t.value); if (v == null && t.value.trim()) return; medir(f, d.m, v); }
  else if (d.e) { const v = lerNum(t.value); if (v == null && t.value.trim()) return; f.ease[d.e] = v || 0; gravar('fichas'); refazerFolgas(f, t); vestida = true; desenhar(f); }
  else if (d.f === 'name' || d.f === 'notas') { f[d.f] = t.value || (d.f === 'name' ? PECAS[f.peca].nome : ''); f.updatedAt = agora(); gravar('fichas'); if (d.f === 'name') { const a = $('.abas [aria-current]'); if (a) a.firstChild.textContent = f.name; $('#resumo').innerHTML = resumo(f); } }
});
function refazerFolgas(f, exceto) {
  $$('[data-e]').forEach(i => { if (i !== exceto) i.value = num(f.ease[i.dataset.e] || 0); });
  $$('[data-corte]').forEach(b => (b.textContent = corte(f, b.dataset.corte) ? '= ' + num(corte(f, b.dataset.corte)) : ''));
  const a = ajusteDe(f); $$('[name=ajuste]').forEach(r => (r.checked = r.value === a));
}
tela.addEventListener('change', async e => {
  const t = e.target, d = t.dataset, f = fichaAtual();
  if (t.id === 'restaurar' && t.files[0]) {
    try { const n = restaurar(await t.files[0].text()); mostrar(); avisar(`Cópia restaurada: ${plural(n, 'registo', 'registos')}.`); }
    catch (x) { avisar(x.message === 'espaço' ? 'Não há espaço no navegador para esta cópia. Nada foi alterado.' : 'Esse ficheiro não é uma cópia da Costureira Sula. Nada foi alterado.'); t.value = ''; }
  } else if (d.orfa && t.value) {
    const o = ficha(+d.orfa); let id = +t.value;
    if (t.value === 'novo') { const c = arrumar.clientes({ id: novoId(), name: o.name }); Dados.clientes.push(c); gravar('clientes'); id = c.id; }
    o.clientId = id; gravar('fichas'); mostrar(); avisar(`Ficha ligada a ${cliente(id).name}.`);
  } else if (!f) return;
  else if (t.name === 'ajuste') { Object.assign(f.ease, AJUSTES[t.value].v); f.updatedAt = agora(); gravar('fichas'); refazerFolgas(f); vestida = true; desenhar(f); }
  else if (d.m) t.value = num(f.measurements[d.m]);
  else if (d.e) t.value = num(f.ease[d.e] || 0);
  else if (d.f === 'entrega') { f.entrega = t.value; gravar('fichas'); $('#resumo').innerHTML = resumo(f); }
  else if (d.f === 'entregue') { f.entregue = t.checked; gravar('fichas'); $('#resumo').innerHTML = resumo(f); }
  else if (d.f === 'modeloId') { f.modeloId = idNum(t.value); gravar('fichas'); $('#resumo').innerHTML = resumo(f); }
  else if (d.f === 'peca') { if (f.name === PECAS[f.peca].nome) f.name = PECAS[t.value].nome; f.peca = t.value; todas = false; gravar('fichas'); verFicha(f); $('.dados').open = true; $('[data-f=peca]').focus(); }
});
document.addEventListener('provador:medir', () => formCliente());
/* Enter passa para a medida seguinte. */
tela.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.dataset?.m) return;
  e.preventDefault(); const l = $$('[data-m]'), n = l[l.indexOf(e.target) + 1];
  if (n) ativar(fichaAtual(), n.dataset.m, true); else e.target.blur();
});
pequeno.addEventListener('change', () => fichaAtual() && $('#fig') && desenhar(fichaAtual()));

/* Claro e escuro: segue o aparelho até alguém escolher. */
try { const t = localStorage.getItem('theme'); if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t; } catch {}
$('#tema').onclick = () => {
  const r = document.documentElement, escuro = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  r.dataset.theme = escuro ? 'light' : 'dark'; try { localStorage.setItem('theme', r.dataset.theme); } catch {}
};

/* ---------- navegação ---------- */
function mostrar() {
  const h = location.hash.slice(1), [, tipo, id] = h.match(/^(cliente|ficha)-(\d+)$/) || [];
  const sec = ['modelos', 'copia', 'inicio', 'clientes'].includes(h) || tipo ? (tipo ? 'clientes' : h) : Dados.clientes.length || Dados.fichas.length ? 'clientes' : 'inicio';
  aoRolar = null; if (guia.open) guia.close();
  $$('[data-nav]').forEach(a => (a.dataset.nav === sec ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  if (tipo === 'ficha' && ficha(+id)) verFicha(ficha(+id));
  else if (tipo === 'cliente' && cliente(+id)) verCliente(cliente(+id));
  else ({ modelos: verModelos, copia: verCopia, inicio: () => montarInicio(tela, !!Dados.clientes.length), clientes: verClientes })[sec]();
}
addEventListener('hashchange', () => { if (location.hash === '#conteudo') { tela.focus(); return; } ativa = location.hash.startsWith('#ficha') ? ativa : null; todas = false; vestida = false;
  const mudar = () => { mostrar(); scrollTo(0, 0); };
  if (document.startViewTransition && !semMovimento()) { const t = document.startViewTransition(mudar); t.ready.catch(() => {}); t.finished.catch(() => {}); } else mudar(); });
/* Outra janela mudou os dados: recarregar para não os escrever por cima. */
addEventListener('storage', e => { if (Object.values(CHAVES).includes(e.key)) { carregar(); if (!dlg.open && !guia.open) mostrar(); } });
carregar(); mostrar();
/* Endereço da versão antiga: index.html?clientId=123 */
const antigo = new URLSearchParams(location.search).get('clientId'); if (antigo && cliente(+antigo)) ir('cliente-' + antigo);
}
