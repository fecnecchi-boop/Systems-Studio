# Systems Studio — site institucional

Single page com âncoras, PT-BR / EN, Next.js (App Router) + TypeScript +
Tailwind CSS + Framer Motion. Deploy na Vercel.

```bash
npm install
npm run dev        # http://localhost:3000  (PT)  ·  /en (EN)
npm run build
npm run typecheck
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

---

## 8. App de treino (`/treino`)

Aplicativo mobile-first de registro de treino com foco em progressão de carga
no core. Mora no mesmo projeto do site, mas é outro produto: grupo de rota
próprio (`src/app/(treino)/`), root layout próprio, zero dependência dos
componentes do site. Só compartilha os tokens de cor do `globals.css`.

```bash
npm run dev     # http://localhost:3000/treino
npm test        # motor de progressão + guarda alimentar
```

### Requisito fixo do produto

Não existe contagem de calorias, déficit calórico, meta de percentual de
gordura, "fase de definição" nem qualquer recurso de restrição alimentar. O
usuário está em fase de crescimento. Isso não é preferência de interface: é
regra aplicada em duas camadas independentes (veja "Assistente" abaixo) e
coberta por teste.

### Onde fica o quê

| Arquivo | Papel |
|---|---|
| `src/treino/types.ts` | modelo de dados |
| `src/treino/library.ts` | biblioteca inicial de exercícios |
| `src/treino/progression.ts` | **motor**: métricas, PRs, sugestão, platô, semana |
| `src/treino/coach.ts` | guarda alimentar, prompt, digest e análise local |
| `src/treino/store.tsx` | estado + persistência em `localStorage` |
| `src/app/api/treino/coach/route.ts` | endpoint do assistente |
| `src/components/treino/` | interface |

`progression.ts` é puro — sem React, sem rede, sem storage. É o mesmo módulo
que alimenta a tela e o prompt do assistente; se as duas pontas calculassem
separado, o chat acabaria discordando do gráfico.

### Tipos de medida

Quatro, não três: `weight_reps`, `reps`, `time` e `weight_time`. O quarto
existe porque prancha com peso e farmer's walk são **carga × duração** —
medi-los só em tempo esconderia exatamente a variável que o app existe para
acompanhar.

### Regra de progressão

O alvo por exercício (`target: { sets, value }`) é o que define "completou".
Fechou todas as séries no alvo → sobe. Não fechou → mantém.

- **Com carga** (`weight_reps`, `weight_time`): sobe `incrementKg`, que é
  editável por exercício porque depende do equipamento da academia, não do
  movimento. Barra sobe de 2,5 kg; stack de cabo, de 2,5 ou 5; anilha na mão,
  de 1 em 1. Incremento errado faz o app sugerir carga que não dá para montar.
- **Sem carga** (`reps`, `time`): sobe +1 rep / +5 s, ou o dobro quando o RPE
  registrado foi ≤ 7. A base é o nível **sustentado na última sessão**
  (`completedValue`), não o alvo salvo — ancorar no alvo salvo faria a
  sugestão congelar no mesmo número para sempre.
- **Três falhas seguidas na mesma carga** viram `deload_check`: a carga fica
  onde está (a regra é manter), mas o app diz em voz alta que repetir
  "mantenha" indefinidamente também não é progressão.

**Platô**: mesma assinatura em 3 sessões seguidas. A assinatura muda por tipo
de medida — em exercício de peso corporal o peso é sempre o mesmo e comparar
peso dispararia o alerta toda semana. Quem **fecha** o alvo há 3 sessões
recebe um diagnóstico diferente de quem **falha** há 3: o primeiro tem
problema de alvo, o segundo de carga ou de recuperação.

### Assistente

Três caminhos possíveis, nesta ordem:

1. **`guard`** — a mensagem casou com o filtro de restrição alimentar ou com
   sinais de risco. Responde do próprio código, **sem chamar modelo nenhum**.
2. **`ai`** — `ANTHROPIC_API_KEY` configurada: Claude com o histórico real no
   prompt.
3. **`offline`** — sem chave, ou a chamada falhou: análise determinística
   calculada pelo mesmo motor de progressão.

A guarda é determinística de propósito. Requisito de produto não pode depender
de o modelo obedecer ao prompt do sistema — o prompt é a segunda camada, não a
única. Os padrões e os falsos positivos (`"quanto devo comer para ganhar
massa?"` **não** é barrado) estão em `progression.test.ts`.

A resposta traz o modo na primeira linha do corpo, não num cabeçalho: quando a
chamada ao modelo falha no meio e a análise local assume, o cabeçalho já saiu.
A tela sempre diz qual dos três respondeu.

```
ANTHROPIC_API_KEY=      # opcional — sem ela o app funciona inteiro em modo local
```

### Dados

`localStorage`, no navegador do usuário. Sem conta, sem servidor, sem dado de
treino de menor de idade saindo do aparelho. O custo está dito no onboarding e
nos ajustes: limpar os dados do site apaga o histórico, e ele não acompanha o
usuário para outro celular. Por isso há exportar/importar JSON em
**Exercícios → Ajustes**.

### Limites conhecidos

- **`/treino` é público.** Não há autenticação: quem souber a URL abre o app.
  Os dados são locais de cada navegador, então ninguém vê o histórico de
  ninguém — mas o endpoint `/api/treino/coach` gasta crédito de API e está
  aberto. O limite de uso embutido é em memória e, em serverless, cada
  instância tem a própria: segura aba aberta em loop, não atacante. Antes de
  divulgar a URL, vale um limite com estado compartilhado (KV/Redis).
- O app está com `robots: noindex` no layout.
