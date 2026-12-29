/* Guarda tudo no navegador. Usa as mesmas chaves da versão antiga, por isso os dados existentes continuam a abrir. */
const CHAVES = { clientes: 'sulaClients', fichas: 'sulaProfiles', modelos: 'sulaModels' };
const Dados = { clientes: [], fichas: [], modelos: [], podeGuardar: true };

let ultimoId = 0;
const novoId = () => (ultimoId = Math.max(Date.now(), ultimoId + 1));
const agora = () => new Date().toISOString();

function lerLista(chave) {
  let bruto = null;
  try { bruto = localStorage.getItem(chave); } catch { Dados.podeGuardar = false; return []; }
  if (!bruto) return [];
  try { const v = JSON.parse(bruto); if (Array.isArray(v)) return v.filter(x => x && typeof x === 'object'); } catch {}
  /* Dados ilegíveis: guardar uma cópia em vez de apagar. */
  try { localStorage.setItem(chave + '_danificado', bruto); } catch {}
  return [];
}

const texto = v => (v == null ? '' : String(v));
const numeros = (o, zeroConta) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => typeof v === 'number' && isFinite(v) && (v > 0 || (zeroConta && v === 0))));
const idNum = v => (v == null || v === '' || !isFinite(+v) ? null : +v);

const arrumar = {
  clientes: c => ({ ...c, id: idNum(c.id) ?? novoId(), name: texto(c.name) || 'Sem nome', phone: texto(c.phone), email: texto(c.email), notes: texto(c.notes), figura: FIGURAS[c.figura] ? c.figura : 'mulher', createdAt: c.createdAt || agora() }),
  fichas: f => ({ ...f, id: idNum(f.id) ?? novoId(), clientId: idNum(f.clientId), name: texto(f.name || f.measurements?.profileName) || 'Ficha', peca: PECAS[f.peca] ? f.peca : 'completo', modeloId: idNum(f.modeloId), entrega: /^\d{4}-\d\d-\d\d$/.test(f.entrega) ? f.entrega : '', entregue: !!f.entregue, notas: texto(f.notas), measurements: numeros(f.measurements), ease: numeros(f.ease, true), createdAt: f.createdAt || agora() }),
  modelos: m => ({ ...m, id: idNum(m.id) ?? novoId(), name: texto(m.name) || 'Sem nome', category: texto(m.category) || 'outros', difficulty: texto(m.difficulty) || 'medio', status: texto(m.status) || 'rascunho', description: texto(m.description), notes: texto(m.notes), imageUrl: /^data:image\/|^https:/.test(m.imageUrl) ? m.imageUrl : '', createdAt: m.createdAt || agora() })
};

function carregar() { for (const t in CHAVES) Dados[t] = lerLista(CHAVES[t]).map(arrumar[t]); }

function guardar(tipo) {
  try { localStorage.setItem(CHAVES[tipo], JSON.stringify(Dados[tipo])); Dados.podeGuardar = true; return true; }
  catch { Dados.podeGuardar = false; return false; }
}

const cliente = id => Dados.clientes.find(c => c.id === id);
const ficha = id => Dados.fichas.find(f => f.id === id);
const modelo = id => Dados.modelos.find(m => m.id === id);
const fichasDe = id => Dados.fichas.filter(f => f.clientId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);

/* Última vez que esta medida foi tirada ao mesmo cliente, antes desta ficha. */
function medidaAnterior(f, k) {
  if (f.clientId == null) return null;
  const a = fichasDe(f.clientId).find(x => x.id !== f.id && (x.createdAt < f.createdAt || (x.createdAt === f.createdAt && x.id < f.id)) && x.measurements[k]);
  return a ? { valor: a.measurements[k], data: a.createdAt } : null;
}

const copiaDeSeguranca = () => JSON.stringify({ app: 'costureira-sula', versao: 2, data: agora(), clientes: Dados.clientes, fichas: Dados.fichas, modelos: Dados.modelos }, null, 2);

/* Junta uma cópia aos dados atuais: mesmo id é substituído, o resto é acrescentado. Aceita também o JSON de um perfil da versão antiga. */
function restaurar(json) {
  let o = JSON.parse(json);
  if (o && o.measurements) o = { fichas: [o] };
  if (!o || !['clientes', 'fichas', 'modelos'].some(t => Array.isArray(o[t]))) throw new Error('formato');
  let n = 0;
  const antes = { clientes: Dados.clientes, fichas: Dados.fichas, modelos: Dados.modelos };
  for (const t in CHAVES) {
    const mapa = new Map(Dados[t].map(x => [x.id, x]));
    for (const x of Array.isArray(o[t]) ? o[t] : []) if (x && typeof x === 'object') { const y = arrumar[t](x); mapa.set(y.id, y); n++; }
    Dados[t] = [...mapa.values()];
  }
  if (!Object.keys(CHAVES).map(guardar).every(Boolean)) { Object.assign(Dados, antes); Object.keys(CHAVES).forEach(guardar); throw new Error('espaço'); }
  return n;
}
