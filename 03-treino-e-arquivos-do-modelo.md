# Spec 03 — Treino e arquivos do modelo

A lib treina o classificador de linhas e grava os arquivos da versão. O .NET registra a primeira versão no banco quando a API sobe. Fechar o terminal não apaga o modelo.

## Pré-requisito

A spec 02 está pronta. `GET /api/model` devolve `published: null`.

## Arquivos desta spec

```text
lib/src/features.js
lib/src/train.js
lib/src/modelIo.js
lib/package.json
src/InvoiceRecognizer.Api/Program.cs
```

Dependência da lib: `@tensorflow/tfjs`. Script `train`: `node src/train.js`.

## O que o modelo aprende

Sete classes, nesta ordem:

```text
accessKey, taxId, number, date, item, total, other
```

Cada exemplo é uma linha de nota. O vetor de entrada tem tamanho fixo, montado em `lib/src/features.js`:

- tamanho da linha, dividido por 200, no máximo 1
- proporção de dígitos
- 1 se existir uma sequência de 44 dígitos, senão 0
- 1 se a linha casar com CNPJ `99.999.999/9999-99`, senão 0
- 1 se casar com data `dd/mm/aaaa`, senão 0
- 1 se casar com valor brasileiro `1.234,56`, senão 0
- uma flag para cada palavra: `chave`, `cnpj`, `nfe`, `emissao`, `total`, `electrolux`, `filtro`, `qtd`
- 32 posições de trigrama de caracteres, com hash simples (`código % 32`), contagem normalizada pelo tamanho da linha

Normalize o texto antes: minúsculas, sem acento.

Gere no próprio `lib/src/train.js` pelo menos 80 linhas por classe. Varie números, códigos e descrições. Separe 20% como teste e não passe esse pedaço para o `fit`.

Inclua no treino linhas no formato da nota, por exemplo:

```text
chave 35260300000000000100550010001234561000000000
cnpj 12.345.678/0001-90
nf-e 000123456
emissao 15/03/2026
A12345678 FILTRO DE AGUA 2 89,90
valor total 224,80
```

E linhas `other`: endereço, observação, frase sem campo.

## Rede

```text
dense 32, relu
dense 16, relu
dense 7, softmax
```

`adam` com taxa `0.01`, loss `categoricalCrossentropy`, métrica `accuracy`, 40 épocas. A entrada é o tamanho do vetor de `lib/src/features.js`.

## Gravar a versão

`lib/src/modelIo.js` grava e lê o formato layers do TensorFlow.js, com caminhos a partir da raiz do repositório:

```text
models/electrolux-nota/v1/model.json
models/electrolux-nota/v1/weights.bin
models/electrolux-nota/v1/result.json
```

`model.json` contém `modelTopology`, `format: "layers-model"` e `weightsManifest` apontando para `weights.bin`.

`result.json` contém `name`, `folder` e `accuracy`. A pasta é relativa à raiz, por exemplo `models/electrolux-nota/v1`.

O nome da versão é `vN`, com N igual à quantidade de pastas já existentes em `models/electrolux-nota` mais um.

Se `models/published.txt` ainda não existir, o treino grava nele a pasta desta versão. Se já existir, o treino não mexe nesse arquivo.

Exporte uma função `train` que devolve `{ name, folder, accuracy }`. O script `npm run train` chama essa função e imprime o resultado. Ele não abre o SQL Server.

## Registro na API

Na subida da API, se `GetPublishedVersion()` for nula e `models/published.txt` existir, leia o `result.json` dessa pasta e chame `PublishVersion`. Se já houver versão publicada, a subida não publica outra.

## Fora desta spec

OCR, upload, tela e a regra de trocar a versão publicada. Isso fica na spec 07.

## Como verificar

```powershell
cd lib
npm install
npm run train
cd ..
dotnet run --project src/InvoiceRecognizer.Api
```

Em outro terminal:

```powershell
Invoke-RestMethod http://localhost:4318/api/model
```

Rode `npm run train` uma segunda vez, reinicie a API e consulte `GET /api/model` de novo.

## Critérios de aceite

- A acurácia impressa pelo treino é de pelo menos `0,90`.
- `model.json`, `weights.bin` e `result.json` existem na pasta da versão.
- `GET /api/model` mostra a primeira versão como publicada, com a mesma acurácia do `result.json`.
- O segundo treino cria a pasta `v2` e não substitui a publicada.
- Reiniciar a API mantém a mesma versão publicada.
- A lib não abre o SQL Server.
