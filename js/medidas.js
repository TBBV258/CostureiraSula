/* Definição de todas as medidas, das peças e das folgas.
   Para acrescentar uma medida: junte uma linha a MEDIDAS e a chave dela às PECAS que a usam. */
const GRUPOS = { tronco: 'Tronco', cintura: 'Cintura e anca', bracos: 'Braços', pernas: 'Pernas', comprimentos: 'Comprimentos' };

/* tipico: [mulher, homem, criança] em cm. Só serve para desenhar a figura e posicionar a fita, nunca é gravado.
   min/max: fora disto a ficha pede para confirmar. folga: chave da folga correspondente. */
const MEDIDAS = {
  neck:             { nome: 'Pescoço', grupo: 'tronco', tipico: [36, 40, 28], min: 20, max: 60, dica: 'À volta da base do pescoço, com um dedo de espaço por dentro da fita.' },
  shoulder:         { nome: 'Ombro', grupo: 'tronco', tipico: [12.5, 15, 9], min: 5, max: 24, dica: 'Da base do pescoço até à ponta do ombro, de um só lado.' },
  chest:            { nome: 'Peito (acima do busto)', nomeH: 'Peito', grupo: 'tronco', tipico: [88, 98, 62], min: 40, max: 180, folga: 'bustEase', soHomemFolga: true, dica: 'À volta do tronco, por baixo das axilas, com a fita direita atrás.' },
  bust:             { nome: 'Busto', grupo: 'tronco', tipico: [92, 100, 63], min: 40, max: 190, folga: 'bustEase', mulher: true, dica: 'À volta da parte mais cheia do busto, sem apertar, com a fita paralela ao chão.' },
  ribCage:          { nome: 'Abaixo do busto', grupo: 'tronco', tipico: [78, 92, 60], min: 40, max: 170, mulher: true, dica: 'À volta das costelas, logo por baixo do busto.' },
  bustSpan:         { nome: 'Distância entre bicos', grupo: 'tronco', tipico: [18, 20, 13], min: 8, max: 36, mulher: true, dica: 'De um bico do busto ao outro, em linha reta.' },
  neckToBustApex:   { nome: 'Altura do busto', grupo: 'tronco', tipico: [26, 26, 17], min: 12, max: 48, mulher: true, dica: 'Da base do pescoço, junto ao ombro, até ao bico do busto.' },
  backWidth:        { nome: 'Largura das costas', grupo: 'tronco', costas: true, tipico: [35, 41, 26], min: 18, max: 65, dica: 'De cava a cava, a meio das omoplatas.' },
  armscyeDepth:     { nome: 'Altura da cava', grupo: 'tronco', costas: true, tipico: [20, 23, 15], min: 9, max: 38, folga: 'armholeDepthEase', dica: 'Da base da nuca, a direito, até à linha das axilas.' },
  frontNeckToWaist: { nome: 'Altura da frente', grupo: 'tronco', tipico: [36, 41, 26], min: 18, max: 65, dica: 'Da cova do pescoço até à cintura, pelo meio da frente.' },
  backNeckToWaist:  { nome: 'Altura das costas', grupo: 'tronco', costas: true, tipico: [40, 45, 28], min: 18, max: 65, dica: 'Do osso saliente da nuca até à cintura, pelo meio das costas.' },
  waist:            { nome: 'Cintura', grupo: 'cintura', tipico: [74, 86, 57], min: 35, max: 180, folga: 'waistEase', dica: 'À volta da parte mais fina. Peça para dobrar o corpo de lado: a dobra marca a cintura.' },
  topHip:           { nome: 'Anca alta', grupo: 'cintura', tipico: [88, 94, 62], min: 40, max: 190, dica: 'À volta dos ossos da bacia, cerca de 10 cm abaixo da cintura.' },
  hip:              { nome: 'Anca', grupo: 'cintura', tipico: [100, 100, 67], min: 40, max: 200, folga: 'hipEase', dica: 'À volta da parte mais larga da anca, com os pés juntos.' },
  waistToHip:       { nome: 'Da cintura à anca', grupo: 'cintura', tipico: [20, 21, 14], min: 8, max: 36, dica: 'Pelo lado do corpo, da cintura até à linha da anca.' },
  topArm:           { nome: 'Braço', grupo: 'bracos', tipico: [29, 33, 20], min: 12, max: 65, folga: 'topArmEase', dica: 'À volta da parte mais larga do braço, com o braço relaxado.' },
  wrist:            { nome: 'Pulso', grupo: 'bracos', tipico: [16, 18, 13], min: 9, max: 32, folga: 'wristEase', dica: 'À volta do osso do pulso.' },
  sleeveLength:     { nome: 'Comprimento da manga', grupo: 'bracos', tipico: [59, 64, 42], min: 8, max: 85, dica: 'Da ponta do ombro até onde a manga acaba, com o cotovelo um pouco dobrado.' },
  thigh:            { nome: 'Coxa', grupo: 'pernas', tipico: [58, 58, 38], min: 22, max: 110, dica: 'À volta da parte mais larga da coxa, logo abaixo da virilha.' },
  knee:             { nome: 'Joelho', grupo: 'pernas', tipico: [38, 39, 28], min: 18, max: 75, dica: 'À volta do meio do joelho, com a perna direita.' },
  ankle:            { nome: 'Boca da calça', grupo: 'pernas', tipico: [26, 27, 20], min: 14, max: 90, dica: 'À volta do tornozelo, ou a largura que o cliente quer na boca da calça.' },
  rise:             { nome: 'Altura do gancho', grupo: 'pernas', tipico: [27, 27, 20], min: 12, max: 48, dica: 'Com o cliente sentado, pelo lado, da cintura até ao assento da cadeira.' },
  inseam:           { nome: 'Entrepernas', grupo: 'pernas', tipico: [76, 80, 54], min: 10, max: 105, dica: 'Da virilha até à bainha, pelo lado de dentro da perna.' },
  outseam:          { nome: 'Comprimento da calça', grupo: 'comprimentos', tipico: [102, 106, 73], min: 20, max: 135, dica: 'Da cintura até à bainha, pelo lado de fora da perna.' },
  skirtLength:      { nome: 'Comprimento da saia', grupo: 'comprimentos', tipico: [60, 60, 38], min: 15, max: 130, dica: 'Da cintura até à bainha pretendida, pela frente.' },
  topLength:        { nome: 'Comprimento da parte de cima', grupo: 'comprimentos', costas: true, tipico: [62, 74, 44], min: 20, max: 140, dica: 'Da base da nuca até à bainha da blusa, camisa ou casaco.' },
  dressLength:      { nome: 'Comprimento do vestido', grupo: 'comprimentos', tipico: [105, 105, 70], min: 35, max: 185, dica: 'Do ombro, junto ao pescoço, até à bainha, passando pelo busto.' }
};

const PECAS = {
  vestido:  { nome: 'Vestido', medidas: ['neck','shoulder','chest','bust','ribCage','bustSpan','neckToBustApex','backWidth','armscyeDepth','frontNeckToWaist','backNeckToWaist','waist','topHip','hip','waistToHip','topArm','wrist','sleeveLength','dressLength'] },
  blusa:    { nome: 'Blusa ou camisa', medidas: ['neck','shoulder','chest','bust','neckToBustApex','backWidth','armscyeDepth','frontNeckToWaist','backNeckToWaist','waist','hip','topArm','wrist','sleeveLength','topLength'] },
  saia:     { nome: 'Saia', medidas: ['waist','topHip','hip','waistToHip','skirtLength'] },
  calcas:   { nome: 'Calças', medidas: ['waist','topHip','hip','waistToHip','thigh','knee','ankle','rise','inseam','outseam'] },
  casaco:   { nome: 'Casaco', medidas: ['neck','shoulder','chest','bust','backWidth','armscyeDepth','backNeckToWaist','waist','hip','topArm','wrist','sleeveLength','topLength'] },
  completo: { nome: 'Todas as medidas', medidas: Object.keys(MEDIDAS) }
};

/* Pontos de partida para as folgas, em cm. Ajuste aqui ao gosto da casa. */
const AJUSTES = {
  sem:    { nome: 'Sem folga', v: { armholeDepthEase: 0, bustEase: 0, waistEase: 0, hipEase: 0, topArmEase: 0, wristEase: 0 } },
  justo:  { nome: 'Justo',  v: { armholeDepthEase: 1, bustEase: 4, waistEase: 2, hipEase: 3, topArmEase: 3, wristEase: 2 } },
  normal: { nome: 'Normal', v: { armholeDepthEase: 2, bustEase: 8, waistEase: 4, hipEase: 6, topArmEase: 5, wristEase: 4 } },
  largo:  { nome: 'Largo',  v: { armholeDepthEase: 3, bustEase: 14, waistEase: 10, hipEase: 12, topArmEase: 9, wristEase: 6 } }
};

const FIGURAS = { mulher: 'Mulher', homem: 'Homem', crianca: 'Criança' };
const tipico = (k, fig) => MEDIDAS[k].tipico[{ mulher: 0, homem: 1, crianca: 2 }[fig] || 0];
const nomeMedida = (k, fig) => (fig === 'homem' && MEDIDAS[k].nomeH) || MEDIDAS[k].nome;
const folgaDe = (k, fig) => { const m = MEDIDAS[k]; return m.soHomemFolga && fig !== 'homem' ? null : m.folga || null; };
/* Medidas a mostrar para uma peça; a figura de homem dispensa as do busto. */
const medidasDaPeca = (peca, fig) => (PECAS[peca] || PECAS.completo).medidas.filter(k => !(fig === 'homem' && MEDIDAS[k].mulher));
