# Design

## Context

A lib já treina e lê o classificador em `lib/src/features.js` e `lib/src/modelIo.js`. `lib/bridge.cjs` só exporta `ping`. O ponteiro da versão fica em `models/published.txt` e a pasta é `models/invoice-note/vN/`. Ver `proposal.md` para a motivação. O banco continua só no .NET. Os requisitos observáveis estão na spec `invoice-extraction`.

## Goals / Non-Goals

**Goals:**

- `npm run verify`, com o diretório de trabalho em `lib`, lê o fixture de texto e encerra com código 0.
- A mesma função `extractInvoice` fica disponível no callback do Jering, sem tirar o `ping`.

**Non-Goals:**

- Chamar a extração por rota HTTP. A rota ainda não existe.
- Tratar o OCR de uma foto real como aceite. A imagem entra no código, o fixture de texto é o que o script confere.

## Decisions

### `tesseract.js` 7.0.0 só para imagem

`lib/package.json` declara `tesseract.js` na versão `7.0.0` e o script `verify` como `node src/verify-extraction.js`. Essa é a última estável publicada, licença Apache-2.0, uso comercial gratuito.

`extractText` lê o arquivo quando a fonte termina em `.txt`. Para `.png`, `.jpg`, `.jpeg` e `.webp`, cria um worker no idioma `por` com cache em `data/tess` na raiz do repositório e encerra o worker depois da leitura. A raiz é o diretório pai de `lib`, resolvida a partir de `import.meta.url`.

Alternativa considerada: OCR também no fixture `.txt`. Foi descartada porque a spec separa texto de imagem e o aceite é o arquivo de texto.

### A pasta publicada escolhe o modelo

`extractInvoice` lê `models/published.txt` e recusa a chamada com a mensagem `Não há modelo publicado.` quando o arquivo não existe. O texto do arquivo é a pasta relativa, por exemplo `models/invoice-note/v1`. `version` é o nome dessa pasta, `v1`. A extração não reescreve o ponteiro e não chama o treino.

O modelo entra por `loadVersion`. Cada linha não vazia vira o vetor de `lineFeatures`. As classes, nesta ordem, são as do treino: `accessKey`, `taxId`, `number`, `date`, `item`, `total`, `other`. A confiança da linha é a probabilidade softmax da classe escolhida. `averageConfidence` é a média dessas confianças. `ocrText` é o texto lido, antes de quebrar as linhas.

Alternativa considerada: classificar sem o modelo quando a linha casa com uma regex. Foi descartada porque a spec exige o modelo da pasta publicada.

### O parser usa o rótulo e o formato da linha

`parseInvoice` recebe `{ text, label, confidence }[]`.

- Chave: 44 dígitos na linha `accessKey`, ignorando espaços no meio.
- CNPJ: padrão `99.999.999/9999-99` na linha `taxId`.
- Número: dígitos depois de `nf-e` ou `nº` na linha `number`, preservando zeros à esquerda.
- Data: `dd/mm/aaaa` na linha `date`.
- Total: último valor monetário da linha `total`. `224,80` vira o número `224.8`, `45,00` vira `45`.
- Item: só linha `item`. O primeiro token é o código, o último valor monetário é o valor unitário, o inteiro imediatamente anterior é a quantidade e o miolo é a descrição. `confidence` do item é a confiança da linha.

Campo ausente fica `null`. Sem linha `item`, `items` é `[]`. Linha `other` não vira item.

O JSON de exemplo da spec de origem mostra `confidence: 0`. A mesma spec diz que a confiança é a da linha. O script confere código, descrição, quantidade e valor, e exige que `confidence` seja a confiança classificada. Não exige o zero literal.

### A ponte chama o módulo ESM

`lib/bridge.cjs` continua com `ping`. `extractInvoice` recebe o callback primeiro e a fonte em seguida. O sucesso sai em `callback(null, valor)`. A falha sai em `callback(erro)`. O módulo `lib/src/extract.js` entra por `import()`.

## Risks / Trade-offs

- [Pesos publicados ainda têm entrada de 46] → o vetor atual tem 45 posições. Antes do `npm run verify`, o modelo apontado por `models/published.txt` precisa ter sido treinado com essa entrada. Se a pasta publicada ainda for a de 46, apague `models/invoice-note` e `models/published.txt` e rode `npm run train` para gerar de novo a `v1`.
- [O modelo erra o rótulo do fixture] → o parser não procura o campo em outra classe. O aceite falha e os exemplos de treino precisam continuar separáveis, sem mudar as sete classes.
- [OCR de foto real falha] → fora do aceite. O script só lê o `.txt`.
- [`45,00` e `89,90` no JSON] → a conversão brasileira produz número. `45,00` é `45` e `89,90` é `89.9`.

## Migration Plan

Na raiz, entrar em `lib`, rodar `npm install` e, se o modelo publicado não tiver entrada 45, refazer o treino como no risco acima. Depois, `npm run verify`. Para desfazer, parar qualquer uso da ponte, remover os arquivos desta change e tirar `tesseract.js` do `package.json`. O ponteiro e os pesos do treino anterior podem ficar.
