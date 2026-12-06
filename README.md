<div align="center">

# 🧭 Boraí

### Boraí, seu concierge pessoal.

**Já decidiu o que vai conhecer hoje?** Você pede do seu jeito e o concierge do Boraí encontra o lugar, reserva com quem recebe e deixa tudo pronto no seu celular: o jantar com vista, a aula de surf, o passeio de barco, a pousada certa.

![status](https://img.shields.io/badge/status-em%20breve-E9A23B)
![região](https://img.shields.io/badge/come%C3%A7ando%20por-estado%20de%20S%C3%A3o%20Paulo-0A6E8C)
![idiomas](https://img.shields.io/badge/idiomas-pt%20·%20en%20·%20es-0A6E8C)
![site](https://img.shields.io/badge/site-HTML%20%2B%20CSS%20%2B%20JS%20puro-16191C)
![hospedagem](https://img.shields.io/badge/hospedagem-Vercel-black?logo=vercel)
![licença](https://img.shields.io/badge/licen%C3%A7a-propriet%C3%A1ria-red)

**[appborai.com](https://appborai.com)** · *Um produto [T.I.Sunami](https://tisunami.com) 🌊*

</div>

---

## 📌 O que é este repositório

Este é o **site de apresentação do Boraí** (a "página própria"), que vai morar em **appborai.com**. Não é o aplicativo: é a página que explica o Boraí para quem viaja e para quem tem um negócio, mostra o app funcionando e avisa que ele está chegando.

- Página estática: só **HTML, CSS e JavaScript**, sem nenhuma biblioteca e sem etapa de montagem (*build*). O que está na pasta é exatamente o que vai para o ar.
- Três idiomas: **português** (padrão), **inglês** e **espanhol**, trocados no topo sem recarregar a página.
- Quatro páginas: a principal, a **Política de Privacidade**, os **Termos de Uso** e a **Exclusão de conta e dados**.

> **Situação:** o aplicativo ainda não foi lançado. Os botões das lojas mostram "em breve" e a lista de espera está pronta, mas **desligada** (veja [Lista de espera](#-lista-de-espera-me-avise-quando-lançar)).

---

## 🧭 O que é o Boraí

O Boraí é um **concierge pessoal de viagem** dentro do celular. Em vez de abrir dez aplicativos, a pessoa conversa:

```
  Quem viaja                          Concierge do Boraí                       O lugar
 ────────────                      ──────────────────────                   ───────────
 "Jantar com vista para   ──▶     Entende o pedido, faz só
  o mar hoje, para dois"           as perguntas necessárias
                                            │
                                            ▼
                                  Reserva direto com o     ──▶   O atendente do lugar
                                  atendente do lugar              confere a agenda e confirma
                                            │
                                            ▼
                                  Plano pronto no celular,
                                  com o QR Code da reserva
                                            │
                                            ▼
                                  Na chegada, o lugar lê   ──▶   ✅ Visita comprovada
                                  o QR Code                       (só então existe comissão)
```

1. **Peça do seu jeito.** Como falaria com um amigo que mora na cidade.
2. **Ele reserva com os lugares, na hora.** Restaurante, bar, aula, passeio, bem-estar, cultura, onde dormir.
3. **Mostre o QR Code na chegada.** O lugar lê o código e a visita fica comprovada.

**Grátis para o viajante. Nada é pago antes.** A conta é paga direto ao lugar, como sempre.

**Só quem foi avalia:** só pode dar nota quem teve a visita comprovada. Nota alta vira celebração; nota baixa vira conselho para o lugar melhorar.

**Começando pelo estado de São Paulo**, primeiro pelas cidades do interior, e crescendo cidade a cidade junto com os negócios que entram.

---

## 👥 Os dois públicos

O topo da página separa quem chega com dois botões cheios, lado a lado:

| | Quem é | O que a página mostra | Para onde o botão leva |
|---|---|---|---|
| 🧳 | **Sou viajante** | Como pedir, o plano montado, o QR Code, as avaliações de quem foi | Bloco **Baixar o app** (lojas "em breve" + lista de espera) |
| 🏪 | **Tenho um negócio** | Como o Boraí leva até o negócio quem acabou de chegar na cidade, em abas por tipo de negócio | Seção **Para negócios**, com o botão para assinar o plano BotAí em [tisunami.com/botai](https://tisunami.com/botai) |

Para negócios, as abas explicam os três passos de cada tipo: **restaurante, bar e café**, **aulas e passeios**, **pousada e hotel** e **casa de temporada** (anfitriões de aluguel por temporada). O negócio **só paga quando o cliente chega** e o QR Code é lido. Todo plano BotAí já inclui o Boraí.

---

## 🗺️ Mapa das seções da página principal

| # | Seção | Endereço | O que tem |
|---|---|---|---|
| 1 | **Topo** | `/` | A pergunta "Já decidiu o que vai conhecer hoje?", os dois botões, o celular passando as telas do app (pedir, plano, lugar, QR Code, celebrar) |
| 2 | **Momentos** | — | Faixa de fotos que passa sozinha: jantar a dois, aula de surf, yoga, vista, pousada, viagem a trabalho |
| 3 | **Como funciona** | `#como` | Os 3 passos e o selo "Grátis para o viajante" |
| 4 | **Um plano montado de verdade** | — | Conversa de exemplo que vira um cartão com dois horários reservados |
| 5 | **Só quem foi avalia** | `#avaliar` | Avaliação por visita comprovada, com celebração |
| 6 | **O que dá para reservar** | `#reservar` | Comer, beber, aulas, passeios, bem-estar, cultura, onde dormir; faixa de viagem a trabalho |
| 7 | **Para negócios** | `#negocios` | Abas por tipo de negócio e o botão para o BotAí |
| 8 | **A família** | — | Tagged · Blimey · Boraí, com uma conta só |
| 8b | **Momento da marca** | `#marca` | fundo azul fundo; "Boraí" enorme, letras subindo uma a uma, acento com um leve movimento; o bloco fica preso e a seção seguinte sobe por cima, como uma cortina |
| 9 | **Baixar o app** | `#baixar` | App Store e Google Play "em breve" + lista de espera (desligada) |
| 10 | **Perguntas frequentes** | `#perguntas` | É pago? Como o lugar sabe que eu fui? E se eu não puder ir? Meus dados? Funciona na minha cidade? Outra conta? |
| 11 | **Rodapé** | — | Privacidade, termos, exclusão de dados, contato e "Um produto T.I.Sunami" |

### Páginas de apoio

| Página | Endereço | Atalhos que também funcionam |
|---|---|---|
| Política de Privacidade | `/privacidade` | `/privacy`, `/privacidad` |
| Termos de Uso | `/termos` | `/terms`, `/terminos` |
| Exclusão de conta e dados | `/exclusao-de-dados` | `/delete-data`, `/eliminar-datos` |
| Para negócios (provisório) | `/negocios` | leva para `tisunami.com/botai` |

As três páginas legais têm o texto completo em pt, en e es. São uma **primeira versão** e precisam passar por um advogado antes do lançamento.

---

## 📁 Estrutura das pastas

```
borai-landing/
├── index.html               # página principal (o texto em português mora aqui)
├── privacidade.html         # Política de Privacidade (pt, en, es na mesma página)
├── termos.html              # Termos de Uso (pt, en, es)
├── exclusao-de-dados.html   # como pedir a exclusão da conta e dos dados (pt, en, es)
├── favicon.svg              # ícone da aba do navegador (o mesmo de assets/marca/borai-icone.svg)
├── vercel.json              # endereços limpos, atalhos, cabeçalhos de segurança e cache
├── css/
│   └── borai.css            # todo o visual: cores, letras, cartões, movimento, celular
├── js/
│   ├── borai.js             # idioma, movimento, celular, conversa, abas, lista de espera
│   └── textos/
│       ├── en.js            # todos os textos em inglês
│       └── es.js            # todos os textos em espanhol
└── assets/
    ├── marca/               # a marca, pronta para o site e para o app
    │   ├── borai-logo.svg           # logo colorido (fundos claros)
    │   ├── borai-logo-negativo.svg  # logo para fundos escuros ("Bor" branco)
    │   ├── borai-ai.svg             # só o "aí" com o acento
    │   ├── borai-icone.svg / .png   # ícone: "aí" dourado no quadrado azul (PNG 512×512)
    │   └── borai-partilha.png       # imagem que aparece ao compartilhar o link (1200×630)
    └── fotos/
        ├── CREDITOS.md      # autor, página e licença de cada foto
        └── *.webp           # fotos otimizadas
```

---

## 💻 Como abrir no seu computador

Não precisa instalar nada do projeto. Só é preciso um servidor simples, porque a página usa endereços como `/css/borai.css` (começando com barra), que não funcionam abrindo o arquivo com dois cliques.

**Opção 1 — com Node.js instalado:**

```bash
npx serve .
```

Depois abra o endereço que aparecer (normalmente `http://localhost:3000`).

**Opção 2 — com a ferramenta da Vercel** (imita o site publicado, inclusive os endereços limpos e os atalhos do `vercel.json`):

```bash
npx vercel dev
```

> Rodando no computador, o navegador mostra um erro de "arquivo não encontrado" para `/_vercel/insights/script.js`. É normal: esse arquivo só existe no site publicado (é o contador de visitas anônimo da Vercel).

### Testes que fazemos antes de entregar

- Larguras de **1440** (computador), **768** (tablet) e **375** (celular), nos três idiomas.
- Nada pode vazar para o lado nem ficar cortado.
- A troca de idioma tem que funcionar sem recarregar.

---

## 🌎 Idiomas

- O **português** está escrito direto no HTML. Inglês e espanhol ficam em `js/textos/en.js` e `js/textos/es.js`.
- Cada texto que muda de idioma tem uma **chave**:
  - `data-t="hero.nota"` → troca o texto;
  - `data-t-html="hero.titulo"` → troca o texto com destaque (negrito, itálico, link);
  - `data-t-attr="placeholder:lista.exemplo"` → troca um atributo (por exemplo, o texto de exemplo dentro do campo).
- **Para mudar um texto:** altere o português no HTML e a mesma chave em `en.js` e `es.js`.
- **Qual idioma abre primeiro**, nesta ordem:
  1. o endereço com `?lang=en` (ou `es`, `pt`);
  2. o idioma que a pessoa escolheu da última vez (guardado só no navegador dela);
  3. o idioma do navegador;
  4. português.
- Nas páginas legais, cada idioma é um bloco inteiro (`data-lang="pt"`, `"en"`, `"es"`) e só o do idioma escolhido aparece.

---

## 🖼️ Fotos e licenças

Todas as fotos são da **[Unsplash](https://unsplash.com)**, sob a **[Licença Unsplash](https://unsplash.com/license)**: uso gratuito, inclusive comercial, sem obrigação de citar o autor (citamos mesmo assim). Nenhuma é do plano pago Unsplash+. Nenhuma mostra marca, placa ou nome de negócio.

| Arquivo | O que mostra | Autor |
|---|---|---|
| `hero-praia.webp` | Pôr do sol em Maresias, São Sebastião (SP) | mauRÍCIO SANTOS |
| `vista-montanha.webp` | Serra da Mantiqueira em Campos do Jordão (SP) | Matheus Kubota |
| `viajantes-felizes.webp` | Amigos abraçados num mirante | Helena Lopes |
| `aula-surf.webp` | Turma de surf com instrutor | Nick Fewings |
| `aula-yoga.webp` | Aula de yoga na praia | Kaylee Garrett |
| `vista-mar.webp` | Catamarã em mar cristalino | Bernd Dittrich |
| `jantar-a-dois.webp` | Mesa para dois à beira-mar | Holger Woizick |
| `viagem-negocios.webp` | Viajante com notebook e celular | bruce mars |
| `pousada.webp` | Varanda de pousada com vista para as colinas | Caroline Badran |

Os links de cada foto e de cada autor estão em [`assets/fotos/CREDITOS.md`](assets/fotos/CREDITOS.md) e também em comentários no `index.html`, logo acima de onde cada foto é usada.

**Para trocar uma foto:** use só foto com licença livre (Unsplash ou Pexels) ou foto de parceiro com autorização por escrito. Salve em `.webp` com até uns 400 KB, mantenha o mesmo nome do arquivo (ou troque nos lugares onde ele aparece) e atualize o `CREDITOS.md`.

---

## ✉️ Lista de espera ("Me avise quando lançar")

O campo de e-mail está **pronto, mas desligado**.

| Situação | O que acontece |
|---|---|
| **Hoje** (destino vazio) | No site publicado o campo **fica escondido** e nenhum e-mail é guardado |
| **Prévia** | Abrindo no computador (`localhost`) ou com `?previa=lista` no endereço, o campo aparece. Ao enviar, mostra "Prévia: nada foi enviado" |
| **Ligada** (destino preenchido) | O campo aparece e cada e-mail é enviado ao destino |

### Onde ligar

O destino fica em **um lugar só**: o atributo `data-destino` do formulário `<form id="lista-espera">`, no `index.html`. Há um comentário logo acima dele explicando.

```html
<form class="lista" id="lista-espera" data-destino="" novalidate hidden>
<!--                                   ↑ cole aqui o endereço https que recebe os e-mails -->
```

O site envia, para esse endereço, um pedido no formato JSON:

```json
{ "email": "pessoa@exemplo.com", "idioma": "pt", "pagina": "appborai.com" }
```

### Proteções

- E-mail conferido antes do envio.
- Campo invisível que pega robôs.
- Aviso com link para a privacidade ao lado do campo.
- **Nenhuma chave ou senha no código.** O endereço precisa funcionar sem segredo, porque tudo o que está no site pode ser lido por qualquer pessoa.

### O que precisa ser aprovado antes de ligar

1. **Onde os e-mails vão ficar.** Por exemplo, um formulário pronto do Formspree, ou uma função própria na Vercel gravando no banco da T.I.Sunami.
2. **O texto da seção "Lista de espera"** na Política de Privacidade, de preferência revisado pelo advogado. Ele promete guardar só o e-mail, o idioma e a data, usar só para o aviso de lançamento e apagar depois.
3. **Quem manda o aviso de lançamento**, sempre com o link de "sair da lista".
4. **O OK do Erling.** Nada que guarda dados vai ao ar sem ele.

---

## 🚀 Publicação (Vercel + appborai.com)

> ⚠️ **Só com o OK do Erling.** Este repositório ainda não está publicado.

Quando houver o OK:

1. Na Vercel, **importar este repositório** (Add New → Project). É um site estático: não precisa de comando de montagem e a pasta de saída é a raiz.
2. A ramificação **`main`** vira o site no ar. A **`develop`** é para trabalhar antes; cada envio nela gera uma prévia com endereço próprio.
3. Em **Settings → Domains**, adicionar `appborai.com` e `www.appborai.com` e seguir as instruções de DNS que a Vercel mostrar no registro do domínio.
4. Ligar o **Web Analytics** da Vercel (contagem de visitas anônima e sem cookies, já citada na Política de Privacidade).

O `vercel.json` já cuida de:

- **endereços limpos:** `/termos` em vez de `/termos.html`;
- **atalhos em inglês e espanhol** para as páginas legais;
- **cabeçalhos de segurança;**
- **cache:** longo para as fotos e de 1 hora para CSS e JS.
- **Ao mudar CSS ou JS, aumente o número `?v=`** em `borai.css`, `borai.js`, `en.js` e `es.js` nas 4 páginas. Sem isso, quem já visitou o site fica até 1 hora com o arquivo antigo junto com a página nova (foi o que deixou as abas de negócios vazias em 6/12/2026).

### Ramificações

| Ramificação | Para quê |
|---|---|
| `main` | O que está (ou vai estar) no ar em appborai.com |
| `develop` | Onde as mudanças são feitas e conferidas antes de ir para a `main` |

---

## 🎨 Visual

| | Nome | Cor | Onde aparece |
|---|---|---|---|
| 🟦 | **Azul Maré** | `#0A6E8C` | Cor principal: botões, links, destaques |
| | Maré funda | `#08566E` | Botão ao passar o mouse, títulos das páginas legais |
| | Maré clara | `#E3EEF1` | Fundos suaves (seção de negócios, etiquetas) |
| 🟨 | **Sol** | `#E9A23B` | **Só** em estrelas, celebração, selo "visita comprovada", o grifo dos títulos **e o "aí" da marca** (exceção aprovada pelo Erling) |
| 🟫 | **Fundo areia** | `#EFEDE6` | Fundo da página: um branco quente e suave, que não cansa a vista (nunca branco puro) |
| ⬜ | Cartão | `#FAF8F3` | Cartões, um pouco mais claros que o fundo para se destacarem |
| | Linha | `#E2DED4` | Bordas finas dos cartões |
| ⬛ | Texto | `#16191C` | Títulos e texto principal |
| | Texto de apoio | `#4F555B` | Parágrafos e linhas de apoio |

**Contraste medido** (o mínimo recomendado para leitura é 4,5:1):

| Texto | Sobre o fundo areia | Sobre o cartão | Sobre a Maré clara |
|---|---|---|---|
| Títulos `#16191C` | 15,1:1 | 16,6:1 | 14,9:1 |
| Texto de apoio `#4F555B` | 6,4:1 | 7,1:1 | 6,4:1 |
| Azul Maré `#0A6E8C` | 5,0:1 | 5,5:1 | 4,9:1 |
| Branco no botão Maré | 5,8:1 | | |
| "aí" pequeno no texto, sobre o azul fundo `#F6BF4F` | 4,6:1 | | |
| Dourado do "aí" `#F6BF4F` sobre o azul fundo `#08566E` | | | 4,6:1 (seção da marca) |

O celular do topo e a faixa de fotos mantêm os tons do app (fundo `#F6F6F3`, cartão branco), para parecerem a tela real.

- **Letras:** **Poppins** nos títulos e no nome "Boraí"; a letra do próprio aparelho no texto corrido.
- **Marca:** "Bor" em Azul Maré e "aí" em dourado (degradê `#F6BF4F` → `#EDA93A` → `#DC8F22`, sem contorno). O acento do "í" é uma barra inclinada com as pontas cortadas na horizontal (chanfro), que sugere movimento. O braço do "r" encosta no "a" e as duas cores se encontram num corte diagonal com a mesma inclinação do acento. O "aí" lembra "AI" (inteligência artificial): **Bor + aí**. No fundo claro o dourado é decorativo (contraste baixo); onde o "aí" precisa ser lido, ele aparece sobre o azul fundo. Arquivos em `assets/marca/` (veja abaixo); ao trocar um deles, aumente o `?v=` nos endereços, porque a pasta /assets fica guardada por 1 ano no navegador.
- **Grifo nos títulos:** a palavra principal em Azul Maré com uma faixa Sol bem clara **atrás** das letras (letras como j, g, p e ç passam por cima). Em "Nenhuma fila, nenhuma ligação" cada parte é grifada uma depois da outra quando a seção aparece.
- **Formas:** cantos macios (cartões arredondados, botões em pílula), sombra quase invisível e muito ar em volta.
- **Movimento leve, nunca parado:**
  - fotos que se aproximam de leve ao rolar a página;
  - cartões que sobem com suavidade;
  - o celular passando as telas sozinho;
  - um fundo que se move devagar;
  - cartões que respondem ao mouse.
- Quem pede ao aparelho **menos movimento** recebe a página parada.
- Os botões principais são **cheios e com contraste** que se lê bem.

---

## 👨‍👩‍👧 A família

| | App | Papel |
|---|---|---|
| 🏷️ | **Tagged** | App da T.I.Sunami; quem tem conta nele já entra nos outros dois |
| 💬 | **Blimey** | App da mesma família, com o mesmo login |
| 🧭 | **Boraí** (este site) | O concierge pessoal de viagem |

Os três usam **uma conta só**: quem já tem conta em um, já tem nos três. Na página, o bloco "Entre com sua conta da Tagged" mostra isso. Do lado dos negócios, o Boraí vem junto com o **[BotAí](https://tisunami.com/botai)**: o atendente virtual do negócio conversa com o concierge do Boraí e confirma as reservas. O Boraí tem o seu próprio site (este) e **não mora dentro de tisunami.com**; lá aparece só a menção e o link para cá.

---

## 📝 Cuidados com o conteúdo

- **Sem números inventados** (nada de "mil restaurantes") e **sem data prometida** de lançamento.
- **Nenhuma marca de terceiros como parceira.** Para aluguel por temporada, a página diz só "funciona também para anfitriões de aluguel por temporada".
- **Nenhum segredo nos arquivos.** Nada de chave, senha ou token: tudo neste repositório pode ser lido por qualquer pessoa.
- **Contato atual:** `privacidade@apptagged.com`. Trocar se for criado um e-mail @appborai.com.

---

<div align="center">

**© 2026 T.I.Sunami. Todos os direitos reservados.**
Software e conteúdo proprietários. Proibida a cópia, distribuição ou modificação sem autorização por escrito. Veja [LICENSE](LICENSE).
As fotos seguem a licença de cada autor, listada em [`assets/fotos/CREDITOS.md`](assets/fotos/CREDITOS.md).

---

**Boraí** · seu concierge pessoal 🧭
*Um produto **T.I.Sunami** 🌊*

</div>
