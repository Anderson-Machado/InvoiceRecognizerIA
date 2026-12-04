# Design

## Context

A API já sobe em `net10.0` na porta `4318`, cria o database e expõe `GET /api/model`. `InvoiceDb.PublishVersion` grava a ficha e reescreve `models/published.txt`. A lib ainda só exporta `ping` em `lib/bridge.cjs`. Ver `proposal.md` para a motivação. O TensorFlow.js fica na lib, sem compilação nativa. O banco continua só no .NET.

## Goals / Non-Goals

**Goals:**

- `npm run train`, com o diretório de trabalho em `lib`, grava `v1` na raiz do repositório e imprime acurácia de pelo menos `0.90`.
- A primeira subida da API depois desse treino publica essa versão. A segunda execução do treino cria `v2` e deixa a publicada intacta.

**Non-Goals:**

- Chamar o treino pela rota `POST /api/training`. Essa rota ainda não existe.
- Carregar o modelo no `GET /api/model`. A rota só lê a ficha.

## Decisions

### `@tensorflow/tfjs` 4.22.0, sem pacote nativo

`lib/package.json` declara `@tensorflow/tfjs` na versão `4.22.0` e o script `train` como `node src/train.js`. Essa é a última estável publicada, licença Apache-2.0, uso comercial gratuito. A tag `next` é `4.23.0-rc.0` e fica de fora.

Alternativa considerada: `@tensorflow/tfjs-node`. Foi descartada porque a visão trava TensorFlow.js puro, sem compilação nativa. A gravação em disco usa o `IOHandler` do pacote puro e o `fs` do Node, não o handler de arquivo do pacote nativo.

### Vetor fixo de 46 posições

`lib/src/features.js` normaliza a linha para minúsculas e sem acento, e devolve um vetor nesta ordem: tamanho dividido por 200 com teto 1, proporção de dígitos, flag de 44 dígitos seguidos, flag de CNPJ, flag de data `dd/mm/aaaa`, flag de valor `1.234,56`, oito flags das palavras `chave`, `cnpj`, `nfe`, `emissao`, `total`, `electrolux`, `filtro` e `qtd`, e 32 contagens de trigrama. O hash do trigrama é `código % 32`, e cada contagem é dividida pelo tamanho da linha. Linha vazia não divide por zero: as contagens ficam em zero.

A rede é `dense 32 relu`, `dense 16 relu`, `dense 7 softmax`. Otimizador `adam` com taxa `0.01`, loss `categoricalCrossentropy`, métrica `accuracy`, 40 épocas. As classes, nesta ordem, são `accessKey`, `taxId`, `number`, `date`, `item`, `total`, `other`.

### Dados gerados no script, com teste separado

`lib/src/train.js` gera pelo menos 80 linhas por classe, variando números, códigos e descrições, inclusive os exemplos de nota da spec de origem. Embaralha, separa 20% como teste e chama `fit` só com o restante. A acurácia gravada e impressa é a do teste. A função exportada `train` devolve `{ name, folder, accuracy }`. O script chama essa função e imprime o objeto. A raiz do repositório é o diretório pai de `lib`, resolvida a partir de `import.meta.url`, não a partir do diretório de trabalho.

O nome `vN` conta os diretórios já presentes em `models/electrolux-nota`. A primeira execução, com a pasta ausente, é `v1`.

### Arquivos da versão e o ponteiro

`lib/src/modelIo.js` grava `model.json` no formato layers: `modelTopology`, `format: "layers-model"` e `weightsManifest` com `paths: ["weights.bin"]`. Os bytes dos pesos vão para `weights.bin`. `result.json` guarda `name`, `folder` e `accuracy`. `folder` é relativo à raiz, por exemplo `models/electrolux-nota/v1`.

`models/published.txt` só é criado quando não existe. O conteúdo é o `folder`, sem linha extra. Um treino seguinte não abre esse arquivo para escrita.

Alternativa considerada: o treino chamar o .NET para publicar. Foi descartada porque a spec separa os papéis: a lib grava o ponteiro na primeira vez, e só o .NET publica no banco.

### A subida publica uma vez

Depois de `EnsureCreated`, `Program.cs` lê `GetPublishedVersion`. Se houver ficha publicada, não faz nada. Se não houver e `models/published.txt` existir, lê o `folder` do arquivo, abre o `result.json` dessa pasta e chama `PublishVersion(name, folder, accuracy)`. `PublishVersion` reescreve `published.txt` com o mesmo `folder`. A rota `GET /api/model` não muda.

## Risks / Trade-offs

- [Acurácia do teste abaixo de `0.90`] → os exemplos por classe e a rede estão fixos na spec. Se o treino ficar abaixo, o aceite falha e os exemplos precisam ficar mais separáveis, sem mudar as sete classes nem a arquitetura.
- [`PublishVersion` reescreve `published.txt`] → o conteúdo continua sendo o folder já apontado. Não promove `v2`.
- [FLOAT do SQL Server e o número do `result.json`] → a acurácia vai como `double`. A conferência do aceite compara o valor devolvido por `GET /api/model` com o `result.json`.
- [Diretório de trabalho em `lib`] → os caminhos de `models/` nascem da raiz calculada pelo arquivo, então `npm run train` não grava `lib/models`.

## Migration Plan

Na raiz, entrar em `lib`, rodar `npm install` e `npm run train`, voltar à raiz e subir a API. Consultar `GET /api/model`. Rodar o treino de novo, reiniciar a API e consultar outra vez. Para desfazer, parar a API, remover os arquivos desta change e apagar `models/electrolux-nota` e `models/published.txt` criados pelo treino. A linha publicada no banco, se tiver sido criada por esta change, pode ser removida junto com esse desfazer.
