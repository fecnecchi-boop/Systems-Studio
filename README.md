# Systems Studio — site institucional

Single page com âncoras, PT-BR / EN, Next.js (App Router) + TypeScript +
Tailwind CSS + Framer Motion. Deploy na Vercel.

```bash
npm install
npm run dev        # http://localhost:3000  (PT)  ·  /en (EN)
npm run build
npm run typecheck
npm test           # leitor de cardápio, link e contraste das prévias
```

---

## 1. O que precisa ser preenchido antes de publicar

Tudo mora em **`src/content/site.config.ts`**. Os campos abaixo estão com
placeholder e aparecem como placeholder no site — de propósito, para não
inventar dado nenhum.

| # | Campo | Onde aparece |
|---|-------|--------------|
| 1 | `WHATSAPP_NUMBER` | Todos os CTAs. **É a conversão do site.** |
| 2 | `FOUNDERS[].name` | Seção Time (mostra a etiqueta "Nome a preencher") |
| 3 | `BUILT_SYSTEMS[].sector` e `.body` | Seção Sistemas |
| 4 | `SOCIAL.instagram` / `.email` | Rodapé (`null` esconde o link) |
| 5 | `SITE_URL` | Canonical, Open Graph, sitemap |

Em produção, `WHATSAPP_NUMBER` e `SITE_URL` também podem vir de variáveis
de ambiente, sem mexer no código (veja `.env.example`):

```
NEXT_PUBLIC_WHATSAPP_NUMBER=5511987654321
NEXT_PUBLIC_SITE_URL=https://systemsstudio.vercel.app
```

Duas travas evitam que o site suba com o número falso:

- uma faixa no rodapé listando o que falta, **visível só em `npm run dev`**
  (`PlaceholderGuard` é removido do bundle de produção);
- um aviso no log de `npm run build`.

Depois de preencher os nomes reais, marque `placeholder: false` em cada
sócio e em cada sistema — é isso que apaga as etiquetas "Nome a preencher"
e "Texto placeholder" da página.

## 2. Logo

O monograma foi **reconstruído em vetor** a partir da marca oficial, para
escalar sem perda e não depender de PNG. Geometria: cada glifo visita os
seis vértices de uma grade 2 × 3 (100 × 104 unidades), com traço de 14 e
nós de raio 12. O segundo S é espelhado — é daí que vem a simetria.

A definição vive em `src/components/ui/Logo.tsx` e é reaproveitada em
todos os lugares. Se a marca mudar, mexer nestes cinco arquivos:

- `src/components/ui/Logo.tsx` — marca no site (header, rodapé, hero)
- `src/lib/og.tsx` — `MONOGRAM` + `monogramBoxes()`, usados no card social
- `src/app/apple-icon.tsx` — ícone iOS (importa `monogramBoxes`)
- `src/app/icon.svg` — favicon (um S só; dois glifos somem a 16px)
- `public/logo-mark.svg` — cópia solta do vetor

> **Por que a marca é montada duas vezes.** No site ela é SVG de verdade.
> Nas imagens geradas (`next/og`) ela é montada com divs arredondadas,
> porque o satori desenha `<path>` mas **descarta `<circle>` e subpaths de
> comprimento zero** — some justamente com os nós, e sem eles o monograma
> lê como "52". Ambas as versões saem da mesma grade, então conferem.

Usos da marca devem fixar só a altura (`h-7 w-auto`): o glifo duplo é
~2,1× mais largo que alto, e travar os dois lados encolhe a marca dentro
da caixa em vez de preenchê-la.

## 3. Idiomas

Duas rotas estáticas, cada uma com seu `<html lang>` próprio (root layouts
separados por route group), canonical e `hreflang` recíproco:

- `/` → pt-BR — `src/app/(pt)/`
- `/en` → en — `src/app/(en)/en/`

Textos: `src/content/dict.pt.ts` e `dict.en.ts`. O tipo `Dict` é derivado
do dicionário PT, então **um campo novo em PT quebra o build até existir em
EN** — é de propósito, evita idioma pela metade.

## 4. Rotas e arquivos gerados

Tudo é estático (`○ prerendered`), nada roda em servidor:

| Rota | Origem |
|------|--------|
| `/` · `/en` | `src/app/(pt)/` · `src/app/(en)/en/` |
| `/opengraph-image…` (por idioma) | `src/lib/og.tsx` via `next/og` — PNG gerado no build |
| `/icon.svg` · `/apple-icon` | `src/app/icon.svg` · `src/app/apple-icon.tsx` |
| `/manifest.webmanifest` | `src/app/manifest.ts` |
| `/robots.txt` · `/sitemap.xml` | `src/app/robots.ts` · `src/app/sitemap.ts` |
| 404 | `src/app/global-not-found.tsx` |
| `/cardapio` · `/cardapio/ver` | Ferramenta de cardápio — seção 8. Fora do sitemap, `noindex` |

**Sobre o 404:** como cada idioma tem seu próprio root layout, não existe
layout raiz para a página de erro herdar — ela precisa renderizar o próprio
`<html>`. Isso exige `experimental.globalNotFound` no `next.config.ts`.
Se um upgrade do Next quebrar essa flag, apagar o arquivo e a flag devolve
o 404 padrão sem afetar mais nada.

Há também JSON-LD (`ProfessionalService` + `WebSite` + `WebPage`) em
`src/components/site/StructuredData.tsx`. Ele omite o telefone enquanto o
WhatsApp for placeholder — dado errado em structured data é pior que dado
ausente, porque o Google o mostra como fato.

## 5. Analytics

`@vercel/analytics` + `@vercel/speed-insights`. Basta ativar Analytics no
projeto da Vercel; não há script de terceiro.

Eventos customizados (`src/lib/track.ts`):

- `whatsapp_cta` — `{ where, lang }`, onde `where` é `header`, `hero`,
  `menu-mobile` ou `contato`. É isso que responde "qual bloco converte".
- `lang_switch` — `{ from, to }`
- `menu_tool` — `{ action }`, funil da ferramenta de cardápio (seção 8):
  `link_copy` → `link_whatsapp` → `preview_cta` (o dono do restaurante
  clicou em "Conversar" na prévia).

> Evento customizado exige plano com Web Analytics Plus. Sem ele os
> pageviews continuam contando, só os eventos não aparecem.

## 6. Acessibilidade

- Contraste AA verificado nos dois cinzas: `--color-ash` 7.0:1 sobre preto,
  `--color-slate` 4.9:1 sobre off-white.
- Toda animação respeita `prefers-reduced-motion`.
- O cursor autoral só liga em ponteiro fino e sem reduced-motion; sem JS,
  o cursor nativo permanece.
- Títulos revelados palavra a palavra têm espaço de texto real entre as
  palavras, então continuam legíveis, copiáveis e indexáveis. Em `h1`–`h3`
  o elemento ainda carrega `aria-label` com a frase inteira; num `span`
  genérico o `aria-label` é omitido de propósito, porque parte dos leitores
  de tela ignora esse atributo em elemento sem papel próprio.
- Skip link, landmarks, `aria-current` na navegação, foco sempre visível.
- Sem JS as animações de entrada nunca disparam, o que deixaria tudo em
  `opacity:0` — um `<noscript>` nos dois layouts devolve o estado final.

## 7. Deploy

Importar o repositório na Vercel. Framework detectado automaticamente
(Next.js), sem configuração extra. Definir as duas variáveis de ambiente
da seção 1 e ativar Web Analytics.

## 8. Cardápio em página (`/cardapio`)

Ferramenta de prospecção. O problema nº 1 do pitch é "o cardápio é um PDF
de 2019"; esta página prova o argumento com o cardápio do próprio cliente,
antes da primeira reunião:

1. **Cole o texto** do cardápio como ele vier — copiado do PDF, de uma foto
   (no celular: abrir a foto, tocar e segurar no texto, *Copiar*) ou de uma
   mensagem de WhatsApp.
2. **Confira**: cada linha ganha uma etiqueta (SEÇÃO, ITEM, DESC, PREÇO,
   NOTA) e os preços ficam realçados. A prévia num celular ao lado atualiza
   a cada tecla, e o item sob o cursor fica marcado nela. Item sem preço
   vira aviso clicável.
3. **Envie**: "Copiar link" ou "Mandar no WhatsApp". O dono abre uma página
   de celular com o cardápio dele, busca por prato, botões de WhatsApp /
   Instagram / mapa, versão para impressão — e uma faixa discreta da
   Systems Studio com "Conversar", que abre o WhatsApp do studio com o
   nome do restaurante na mensagem.

Rascunho fica salvo no navegador. O rodapé da prévia tem "Editar", que
reabre aquele cardápio no editor. "Dados para o projeto (.json)" entrega o
cardápio estruturado para quem for construir o site de verdade.

### Por que fica fora do menu do site

A ferramenta gera páginas a partir de um formato — é, tecnicamente, um
template. Linkada na home, ela contradiria "Template pronto é a forma mais
cara de parecer barato". Por isso: sem link no site, `noindex`, fora do
sitemap, e a prévia diz com todas as letras que o site final é desenhado do
zero. As três "direções visuais" (Papel, Noite, Feira) existem para o dono
ver que desenho é escolha, não para virar catálogo.

### Como funciona (sem servidor)

O cardápio inteiro vai **dentro do link**, comprimido no fragmento:
`/cardapio/ver#m1.<deflate + base64url>`. O fragmento nunca é enviado ao
servidor — a Vercel serve a mesma página estática para todo mundo, e o
cardápio só existe no aparelho de quem abre. O cardápio de exemplo dá um
link de ~750 caracteres; nos testes, 90 itens com descrição ficam em ~2.600.
O editor mostra o tamanho e avisa acima de 7 mil.

O link é entrada hostil (qualquer um pode montar um): o decode limita o
tamanho descomprimido (contra "zip bomb"), confere tipo campo a campo,
corta texto longo e remove caracteres de controle e de inversão de
direção. **Nenhuma URL vem do link**: WhatsApp, Instagram e mapa são
montados a partir de dígitos, @ e texto de endereço — um link adulterado
não consegue pôr um `javascript:` ou site falso na página.

### O leitor de cardápio

`src/lib/menu/parse.ts`, puro (sem React), testado com cardápios do jeito
que chegam: PDF com pontilhado, OCR com "RS 42.90", cópia do iFood, lista
de WhatsApp com `*negrito*`, adega com ano no nome, pizzaria com
"PIZZAS (Broto / Grande)" no título. Quando a leitura erra, quatro marcas
forçam a interpretação — e "Arrumar texto" reescreve tudo nesse formato:

```
# Seção
Item — 32,00
> descrição do item
- Item sem preço
* observação de rodapé
```

Na dúvida entre "prato sem preço" e "descrição do prato anterior", o
leitor escolhe o primeiro: aparece como aviso no editor. O erro contrário
sumiria com o prato sem ninguém notar.

### Limites conhecidos

- **Link não é atualizável.** Mudou um preço, gera-se um link novo. Link
  curto, QR code de mesa e edição pelo dono precisariam de armazenamento
  (ex.: Vercel Blob ou Supabase) — decisão de produto, não técnica.
- **Card do WhatsApp é genérico** ("Seu cardápio, em página"): o servidor
  não vê o fragmento, então não sabe o nome do restaurante. Personalizar
  exigiria pôr o nome na query string e renderizar no servidor.
- **PDF com duas colunas** às vezes chega com linhas embaralhadas na
  cópia. O leitor separa "Item 32,00 Outro item 49,00" numa linha só, mas
  não reordena colunas intercaladas — aí as marcas `#`/`>`/`-` resolvem.

### Arquivos

| Arquivo | Papel |
|---------|-------|
| `src/lib/menu/parse.ts` | Texto → seções, itens, preços (+ formato arrumado) |
| `src/lib/menu/codec.ts` | Cardápio ↔ link, com validação de entrada hostil |
| `src/lib/menu/format.ts` | Preço, busca sem acento, links seguros |
| `src/components/menu/MenuStudio.tsx` | O editor (`/cardapio`) |
| `src/components/menu/LineEditor.tsx` | Campo de texto com etiquetas por linha |
| `src/components/menu/MenuView.tsx` | A página do cardápio (prévia e link) |
| `src/components/menu/themes.ts` | As três direções visuais |
| `src/lib/menu/__tests__/` · `src/components/menu/__tests__/` | `npm test` |
