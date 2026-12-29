# Costureira Sula

Fichas de medidas de costura para cada cliente. Site estático, sem servidor nem instalação: abra `index.html` ou publique a pasta (por exemplo no GitHub Pages).

- `js/medidas.js`: medidas, peças, dicas e folgas. É aqui que se acrescenta ou muda uma medida.
- `js/dados.js`: gravação no navegador, cópia de segurança e leitura dos dados da versão antiga.
- `js/manequim.js`: figura e roupa desenhadas a partir das medidas.
- `js/provador.js`: provador da página de início (peças, tecidos e combinações).
- `modelo/`: imagens da modelo 3D e das peças, todas com o mesmo enquadramento (900 × 1080). Para uma peça nova, junte `peca_tecido.webp`, `mini-peca_tecido.webp` e uma linha em `PROVA`.
- `js/palco.js`: animação da figura, fita que se arrasta e página de início.
- `js/app.js`: ecrãs. `css/style.css`: aspeto.

Os dados ficam no `localStorage` do aparelho. Use **Cópia** para os guardar num ficheiro ou passar para outro aparelho.

Tipos de letra: Federo e Figtree, ambos com licença SIL Open Font License.

A modelo do provador é uma personagem 3D, não uma pessoa real. Corpo feito com a base MakeHuman (CC0); roupa, tecidos e cabelo próprios.
