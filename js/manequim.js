/* Figura desenhada a partir das medidas: muda de forma quando os números mudam. */
const Manequim = (() => {
  const S = 3.4, lim = (v, a, b) => Math.min(b, Math.max(a, v)), r = n => Math.round(n * 10) / 10;
  const Y = { gola: 24, pescoco: 48, ombro: 68, peito: 122, busto: 150, costela: 180, cintura: 222, ancaAlta: 256, anca: 296, gancho: 334, coxa: 352, joelho: 448, tornozelo: 578 };

  function geo(m, fig) {
    const v = k => lim(m[k] || tipico(k, fig), tipico(k, fig) * .65, tipico(k, fig) * 1.7);
    const g = {
      pescoco: v('neck') * .165 * S, peito: v('chest') * .168 * S,
      busto: (fig === 'homem' ? v('chest') : v('bust')) * .17 * S, costela: v('ribCage') * .168 * S,
      cintura: v('waist') * .165 * S, ancaAlta: v('topHip') * .172 * S, anca: v('hip') * .175 * S,
      coxa: v('thigh') * .155 * S, joelho: v('knee') * .155 * S, tornozelo: v('ankle') * .145 * S,
      braco: v('topArm') * .155 * S, pulso: v('wrist') * .16 * S
    };
    if (fig === 'homem') g.costela = (g.busto + g.cintura) / 2 + 3;
    g.ombro = Math.max(g.pescoco + v('shoulder') * .95 * S, g.peito + 4);
    g.coxa = Math.min(g.coxa, g.anca / 2 + 3);
    g.perna = g.anca - g.coxa; g.pe = Math.max(g.tornozelo + 5, g.perna * .78);
    g.A = [g.ombro - g.braco * .55, 84]; g.W = [Math.max(g.ombro + 30, g.anca + 26), 312];
    g.bicos = lim(v('bustSpan') / 2 * S, 14, g.busto * .72);
    return g;
  }
  const noBraco = (g, t) => [g.A[0] + (g.W[0] - g.A[0]) * t, g.A[1] + (g.W[1] - g.A[1]) * t];

  /* Curva suave por uma lista de pontos. */
  function curva(p, inicio = 'M') {
    let d = `${inicio}${r(p[0][0])},${r(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += `C${r(b[0] + (c[0] - a[0]) / 6)},${r(b[1] + (c[1] - a[1]) / 6)} ${r(c[0] - (e[0] - b[0]) / 6)},${r(c[1] - (e[1] - b[1]) / 6)} ${r(c[0])},${r(c[1])}`;
    }
    return d;
  }
  const espelho = p => p.map(([x, y]) => [-x, y]);

  function corpo(g) {
    const fora = [[g.ombro, Y.ombro + 3], [g.peito + 1, Y.peito], [g.busto, Y.busto], [g.costela, Y.costela], [g.cintura, Y.cintura], [g.ancaAlta, Y.ancaAlta], [g.anca, Y.anca], [g.perna + g.coxa * .98, Y.coxa], [g.perna * .92 + g.joelho, Y.joelho], [g.pe + g.tornozelo * 1.25, 508], [g.pe + g.tornozelo, Y.tornozelo]];
    const dentro = [[g.pe - g.tornozelo, Y.tornozelo], [g.pe - g.tornozelo * 1.1, 508], [Math.max(2, g.perna * .92 - g.joelho), Y.joelho], [2, Y.coxa], [0, Y.gancho]];
    const pe = `L${r(g.pe + g.tornozelo + 3)},600 Q${r(g.pe)},610 ${r(g.pe - g.tornozelo)},600 L${r(g.pe - g.tornozelo)},${Y.tornozelo}`;
    const peE = `L${r(-g.pe + g.tornozelo)},600 Q${r(-g.pe)},610 ${r(-g.pe - g.tornozelo - 3)},600 L${r(-g.pe - g.tornozelo)},${Y.tornozelo}`;
    return `M${r(-g.pescoco)},${Y.gola}Q0,${Y.gola + 7} ${r(g.pescoco)},${Y.gola}L${r(g.pescoco)},${Y.pescoco}Q${r(g.pescoco + 3)},57 ${r(g.ombro - 5)},${Y.ombro - 3}`
      + curva(fora, 'L') + pe + curva(dentro, 'L') + curva(espelho(dentro).reverse(), 'L') + peE + curva(espelho(fora).reverse(), 'L')
      + `L${r(-g.ombro + 5)},${Y.ombro - 3}Q${r(-g.pescoco - 3)},57 ${r(-g.pescoco)},${Y.pescoco}Z`;
  }
  function braco(g) {
    const p = (t, l) => { const [x, y] = noBraco(g, t); return [x + l, y]; };
    const c = noBraco(g, 1.13);
    return curva([[g.ombro - 9, Y.ombro - 2], p(.06, g.braco * .92), p(.28, g.braco), p(.55, g.braco * .82), p(1, g.pulso), [c[0] + g.pulso * 1.1, c[1]], [c[0] - 1, c[1] + 17], [c[0] - g.pulso, c[1]], p(1, -g.pulso), p(.55, -g.braco * .8), p(.28, -g.braco * .95), [g.peito - 8, Y.peito - 4]]) + 'Z';
  }

  /* Onde a fita passa em cada medida. */
  const volta = (y, l, x = 0) => `M${r(x - l)},${y}Q${r(x)},${r(y + l * .34)} ${r(x + l)},${y}`;
  const reta = (a, b) => `M${r(a[0])},${r(a[1])}L${r(b[0])},${r(b[1])}`;
  const FITA = {
    neck: g => volta(Y.pescoco - 2, g.pescoco), shoulder: g => `M${r(g.pescoco + 1)},52Q${r(g.pescoco + 5)},58 ${r(g.ombro - 3)},${Y.ombro - 2}`,
    chest: g => volta(Y.peito, g.peito), bust: g => volta(Y.busto, g.busto), ribCage: g => volta(Y.costela, g.costela),
    bustSpan: g => reta([-g.bicos, Y.busto + 5], [g.bicos, Y.busto + 5]), neckToBustApex: g => reta([g.pescoco + 2, 54], [g.bicos, Y.busto + 5]),
    backWidth: g => reta([-g.peito + 3, 104], [g.peito - 3, 104]), armscyeDepth: () => reta([0, 50], [0, Y.peito + 6]),
    frontNeckToWaist: () => reta([0, 58], [0, Y.cintura + 8]), backNeckToWaist: () => reta([0, 50], [0, Y.cintura + 8]),
    waist: g => volta(Y.cintura, g.cintura), topHip: g => volta(Y.ancaAlta, g.ancaAlta), hip: g => volta(Y.anca, g.anca),
    waistToHip: g => `M${r(g.cintura)},${Y.cintura}Q${r(g.ancaAlta + 3)},${Y.ancaAlta} ${r(g.anca)},${Y.anca}`,
    topArm: g => { const p = noBraco(g, .28); return volta(r(p[1]), g.braco, p[0]); }, wrist: g => { const p = noBraco(g, 1); return volta(p[1], g.pulso, p[0]); },
    sleeveLength: g => curva([[g.ombro - 3, Y.ombro], [noBraco(g, .28)[0] + g.braco * .8, noBraco(g, .28)[1]], [g.W[0] + g.pulso * .7, g.W[1]]]),
    thigh: g => volta(Y.coxa + 6, g.coxa - 1, g.perna), knee: g => volta(Y.joelho, g.joelho, g.perna * .92), ankle: g => volta(Y.tornozelo - 2, g.tornozelo, g.pe),
    rise: g => curva([[g.cintura - 2, Y.cintura], [g.ancaAlta - 3, Y.ancaAlta], [g.anca - 3, Y.anca], [g.perna + g.coxa - 4, Y.gancho]]),
    inseam: g => curva([[2, Y.gancho + 2], [g.perna * .92 - g.joelho + 3, Y.joelho], [g.pe - g.tornozelo + 2, 592]]),
    outseam: g => curva([[g.cintura, Y.cintura], [g.anca, Y.anca], [g.perna * .92 + g.joelho, Y.joelho], [g.pe + g.tornozelo, 592]]),
    skirtLength: () => reta([0, Y.cintura + 8], [0, 430]), topLength: () => reta([0, 50], [0, 288]),
    dressLength: g => curva([[g.pescoco + 2, 54], [g.bicos, Y.busto + 4], [g.bicos * .9, Y.cintura], [g.bicos, Y.anca], [g.bicos, 446]])
  };
  const CENTRO = { neck: 60, shoulder: 70, topArm: 140, wrist: 300, sleeveLength: 190, waist: 215, topHip: 250, hip: 285, waistToHip: 255, thigh: 360, knee: 440, ankle: 530, rise: 280, inseam: 460, outseam: 400, skirtLength: 330, topLength: 170, dressLength: 240 };

  /* ---------- roupa: também sai das medidas, já com as folgas ---------- */
  let serie = 0;
  const TECIDO = {
    vestido: ['#0b2a4a', id => `<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#0b2a4a"/><circle cx="5.5" cy="5.5" r="2.6" fill="#ffd534"/><circle cx="16.5" cy="16.5" r="2.6" fill="#ffd534"/></pattern>`],
    blusa: ['#fff', id => `<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#fff"/><rect width="5" height="12" fill="#2f9fe6"/></pattern>`],
    saia: ['#ffd534', id => `<pattern id="${id}" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#ffd534"/><path d="M20 1 39 20 20 39 1 20Z" fill="#0b2a4a"/><path d="M20 9 31 20 20 31 9 20Z" fill="#fff"/><circle cx="20" cy="20" r="5" fill="#e4483a"/><circle r="5" fill="#e4483a"/><circle cx="40" r="5" fill="#e4483a"/><circle cy="40" r="5" fill="#e4483a"/><circle cx="40" cy="40" r="5" fill="#e4483a"/></pattern>`],
    calcas: ['#24507c', id => `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="6" height="6" fill="#24507c"/><rect width="1.4" height="6" fill="#3a6a9a"/></pattern>`],
    casaco: ['#e4483a', id => `<pattern id="${id}" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#e4483a"/><path d="M0 6H24M6 0V24" stroke="#0b2a4a" stroke-width="2.5" opacity=".55"/><path d="M0 17H24M17 0V24" stroke="#ffd534" stroke-width="1.2"/></pattern>`]
  };
  /* Medidas completas: o que falta usa o valor típico, só para desenhar. */
  function resolver(m, fig, peca) {
    const t = {}; for (const k in MEDIDAS) t[k] = m[k] || tipico(k, fig);
    if (peca === 'vestido' && !m.sleeveLength) t.sleeveLength = tipico('sleeveLength', fig) * .28;
    return t;
  }
  function roupa(tipo, g, m, fig, e = {}) {
    const f = k => e[k] || 0, id = 'tec' + ++serie;
    const G = geo({ ...m, chest: m.chest + f('bustEase'), bust: m.bust + f('bustEase'), ribCage: m.ribCage + f('bustEase') * .8, waist: m.waist + f('waistEase'), topHip: m.topHip + f('hipEase'), hip: m.hip + f('hipEase') }, fig);
    const ci = G.cintura + 2, al = G.ancaAlta + 2.5, an = G.anca + 3, om = g.ombro + 2, nk = g.pescoco;
    const largura = y => y <= Y.ancaAlta ? ci + (al - ci) * (y - Y.cintura) / (Y.ancaAlta - Y.cintura) : y <= Y.anca ? al + (an - al) * (y - Y.ancaAlta) / (Y.anca - Y.ancaAlta) : an;
    const cm = 3.6, baixo = L => lim(Y.cintura + L * cm, Y.cintura + 12, 596);
    let d = '', mangas = '', extra = '';
    const fecha = (dir, decote) => `M${r(-nk - 6)},56Q0,${decote} ${r(nk + 6)},56L${r(om - 4)},${Y.ombro - 3}` + curva(dir, 'L') + `Q0,${r(dir.at(-1)[1] + 12)} ${r(-dir.at(-1)[0])},${r(dir.at(-1)[1])}` + curva(espelho(dir).reverse(), 'L') + 'Z';
    const cima = [[om, Y.ombro + 3], [G.peito + 2, Y.peito + 4], [G.busto + 3, Y.busto], [G.costela + 3, Y.costela]];
    if (tipo === 'vestido' || tipo === 'blusa' || tipo === 'casaco') {
      const h = tipo === 'vestido' ? baixo(m.dressLength - (tipico('backNeckToWaist', fig))) : baixo(m.topLength - tipico('backNeckToWaist', fig));
      const solto = tipo === 'casaco' ? 5 : 0, lados = [...cima.map(([x, y], i) => [x + (i ? solto : 0), y]), [ci + solto + (tipo === 'blusa' ? 3 : 0), Y.cintura]];
      if (h > Y.ancaAlta + 14) lados.push([al + solto, Y.ancaAlta]);
      if (h > Y.anca + 24) lados.push([an + solto, Y.anca]);
      lados.push([largura(h) + solto + Math.max(0, h - Y.anca) * (tipo === 'vestido' ? .24 : .05), h]);
      d = fecha(lados, tipo === 'vestido' ? 104 : tipo === 'casaco' ? 60 : 74);
      const t = lim(m.sleeveLength / tipico('sleeveLength', fig), .14, 1.05), la = f('topArmEase') * .155 * S * .6 + 4 + solto * .5;
      const w = s => (g.braco + (g.pulso - g.braco) * s) + la, q = (s, l) => { const [x, y] = noBraco(g, s); return [x + l, y]; };
      const mg = curva([[om - 10, Y.ombro - 4], q(.05, w(0)), q(t * .6, w(t * .6)), q(t, w(t))]) + `L${q(t, -w(t)).map(r)}` + curva([q(t, -w(t)), q(t * .5, -w(t * .5)), [G.peito - 7, Y.peito + 8]], 'L') + 'Z';
      mangas = `<path d="${mg}"/><path d="${mg}" transform="scale(-1,1)"/>`;
      if (tipo === 'vestido') extra = `<path d="M${r(-ci)},${Y.cintura}Q0,${r(Y.cintura + ci * .34)} ${r(ci)},${Y.cintura}"/><path d="M${r(ci * .45)},${Y.cintura + 14}Q${r(an * .5)},${Y.anca + 20} ${r(an * .62)},${r(h - 6)}M${r(-ci * .45)},${Y.cintura + 14}Q${r(-an * .5)},${Y.anca + 20} ${r(-an * .62)},${r(h - 6)}"/>`;
      if (tipo === 'blusa') extra = `<path class="liso" d="M${r(-nk - 6)},56L0,78 ${r(-nk + 2)},92 ${r(-nk - 14)},66Z"/><path class="liso" d="M${r(nk + 6)},56L0,78 ${r(nk - 2)},92 ${r(nk + 14)},66Z"/><path d="M0,78V${r(h + 5)}"/>` + [104, 138, 172, 206, 240].filter(y => y < h - 6).map(y => `<circle cx="5" cy="${y}" r="2.2"/>`).join('');
      if (tipo === 'casaco') extra = `<path class="escuro" d="M${r(-nk - 7)},54L0,176 ${r(-nk - 16)},128 ${r(-nk - 23)},100 ${r(-nk - 13)},98Z"/><path class="escuro" d="M${r(nk + 7)},54L0,176 ${r(nk + 16)},128 ${r(nk + 23)},100 ${r(nk + 13)},98Z"/><path d="M0,176V${r(h + 5)}"/><circle cx="7" cy="190" r="3.4"/><circle cx="7" cy="222" r="3.4"/><path d="M${r(-al * .8)},262h${r(al * .42)}M${r(al * .38)},262h${r(al * .42)}"/>`;
    } else if (tipo === 'saia') {
      const h = baixo(m.skirtLength), l = [[ci, Y.cintura]];
      if (h > Y.ancaAlta + 14) l.push([al, Y.ancaAlta]); if (h > Y.anca + 24) l.push([an, Y.anca]);
      l.push([largura(h) + Math.max(0, h - Y.anca) * .2, h]);
      d = `M${r(-ci)},${Y.cintura}Q0,${Y.cintura + 10} ${r(ci)},${Y.cintura}` + curva(l, 'L') + `Q0,${r(h + 14)} ${r(-l.at(-1)[0])},${r(h)}` + curva(espelho(l).reverse(), 'L') + 'Z';
      extra = `<path d="M${r(-ci - 1)},${Y.cintura + 12}Q0,${Y.cintura + 23} ${r(ci + 1)},${Y.cintura + 12}"/>`;
    } else if (tipo === 'calcas') {
      const h = lim(Y.cintura + m.outseam * cm, 372, 594), x = f('hipEase') * .35, boca = Math.max(g.tornozelo * .9, m.ankle * .2 * S), kc = g.perna * .92, t = lim((h - Y.coxa) / (590 - Y.coxa), 0, 1);
      const jo = [kc + g.joelho + 5 + x * .6, Y.joelho], ji = [Math.max(2, kc - g.joelho - 4 - x * .4), Y.joelho], cx = g.perna + (g.pe - g.perna) * t, lb = g.coxa + (boca - g.coxa) * t + 2;
      const fo = [[ci, Y.cintura], [al, Y.ancaAlta], [an, Y.anca], [Math.max(an - 3, g.perna + g.coxa + 3), Y.coxa]], de = [];
      if (h > Y.joelho + 25) { fo.push(jo); de.push(ji); }
      fo.push([cx + lb, h]); de.unshift([Math.max(2, cx - lb), h]); de.push([1.5, Y.coxa], [0, Y.gancho + 5]);
      d = `M${r(-ci)},${Y.cintura}Q0,${Y.cintura + 10} ${r(ci)},${Y.cintura}` + curva(fo, 'L') + curva(de, 'L') + curva(espelho(de).reverse(), 'L') + curva(espelho(fo).reverse(), 'L') + 'Z';
      extra = `<path d="M${r(-ci - 1)},${Y.cintura + 12}Q0,${Y.cintura + 23} ${r(ci + 1)},${Y.cintura + 12}M0,${Y.cintura + 8}V${Y.gancho + 4}M7,${Y.cintura + 20}Q12,${Y.ancaAlta + 20} 1,${Y.anca - 4}M${r(al * .55)},${Y.cintura + 19}L${r(al - 1)},${Y.ancaAlta + 14}M${r(-al * .55)},${Y.cintura + 19}L${r(-al + 1)},${Y.ancaAlta + 14}"/>`;
    } else return '';
    const claro = tipo === 'vestido' || tipo === 'calcas' ? ' clara' : '';
    return `<defs>${TECIDO[tipo][1](id)}</defs><g class="roupa${claro}"><g fill="url(#${id})">${mangas}<path d="${d}"/></g><g class="pesponto">${extra}</g></g>`;
  }
  const CAIXA = { vestido: '-128 40 256 440', blusa: '-128 40 256 290', saia: '-105 210 210 240', calcas: '-95 208 190 400', casaco: '-134 40 268 290', completo: '-136 12 272 604' };
  function icone(tipo) {
    if (tipo === 'completo' || !CAIXA[tipo]) return `<svg viewBox="${CAIXA.completo}" aria-hidden="true">${corpoSvg(geo({}, 'mulher'))}</svg>`;
    const m = resolver({}, 'mulher', tipo); return `<svg viewBox="${CAIXA[tipo]}" aria-hidden="true">${roupa(tipo, geo(m, 'mulher'), m, 'mulher')}</svg>`;
  }
  function corpoSvg(g) { const b = braco(g); return `<g class="corpo"><path d="${b}"/><path d="${b}" transform="scale(-1,1)"/><path d="${corpo(g)}"/></g>`; }

  /* o: { medidas, figura, ativa, visiveis, perto, cy, zoom, peca, folga, vestir (0 a 1), traco (0 a 1) } */
  function svg(o) {
    const fig = o.figura || 'mulher', g = geo(o.medidas || {}, fig), costas = o.ativa && MEDIDAS[o.ativa].costas, p = o.vestir ?? 1;
    const vis = (o.visiveis || []).filter(k => !!MEDIDAS[k].costas === !!costas && k !== o.ativa);
    const pinca = l => curva([[l * g.ombro * .62, 63], [l * g.bicos, Y.busto], [l * g.cintura * .5, Y.cintura], [l * g.anca * .55, Y.anca]]);
    let s = corpoSvg(g) + `<g class="costura"><path d="${pinca(1)}"/><path d="${pinca(-1)}"/><path d="M${r(-g.cintura)},${Y.cintura}Q0,${r(Y.cintura + g.cintura * .34)} ${r(g.cintura)},${Y.cintura}"/>`;
    if (costas) s += `<path d="M0,52V330"/>`;
    else if (fig === 'mulher') s += [1, -1].map(l => `<path class="cheia" d="M${r(l * g.busto * .86)},${Y.busto + 10}Q${r(l * g.bicos)},${Y.busto + 34} ${r(l * 5)},${Y.busto + 14}"/>`).join('');
    s += '</g>';
    if (o.peca && o.peca !== 'completo') s += `<g transform="translate(0,${r((1 - p) * -46)})" opacity="${r(p * 10) / 10}">${roupa(o.peca, g, resolver(o.medidas || {}, fig, o.peca), fig, o.folga)}</g>`;
    s += '<g class="linhas">' + vis.map(k => `<g data-medida="${k}"><title>${nomeMedida(k, fig)}</title><path class="fio" d="${FITA[k](g)}"/><path class="alvo" d="${FITA[k](g)}"/></g>`).join('') + '</g>';
    if (o.ativa) {
      const d = FITA[o.ativa](g), t = o.traco ?? 1, id = 'risco' + ++serie;
      s += `<mask id="${id}" maskUnits="userSpaceOnUse" x="-400" y="0" width="800" height="640"><path d="${d}" pathLength="1" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="${t > .98 ? 'square' : 'butt'}" stroke-dasharray="${t} 2"/></mask><g class="fita-corpo" mask="url(#${id})"><path class="f0" d="${d}"/><path class="f1" d="${d}"/><path class="f2" d="${d}"/></g>`;
    }
    const meia = Math.max(150, g.W[0] + g.pulso + 16), z = o.zoom ?? (o.perto ? 1 : 0), c = o.cy ?? centro(o.ativa), mix = (a, b) => r(a + (b - a) * z);
    return `<svg viewBox="${mix(-meia, -125)} ${mix(10, c - 105)} ${mix(meia * 2, 250)} ${mix(604, 210)}" role="img" aria-label="Figura ${costas ? 'de costas' : 'de frente'}${o.peca ? ' com a peça vestida' : ''}${o.ativa ? ', fita em: ' + nomeMedida(o.ativa, fig) : ''}">${s}</svg>`;
  }
  const centro = k => lim(CENTRO[k] || 135, 115, 505);
  return { svg, icone, resolver, centro };
})();
