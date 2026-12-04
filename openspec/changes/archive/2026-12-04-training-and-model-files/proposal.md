# Proposal

## Why

O catálogo de versões existe, mas ainda não há modelo em disco nem versão publicada. Sem o treino da lib e o registro da primeira versão na subida da API, a extração da nota não tem classificador para usar.

## What Changes

- A lib passa a treinar um classificador de linhas com `@tensorflow/tfjs` e a gravar `model.json`, `weights.bin` e `result.json` em `models/electrolux-nota/vN/`.
- `npm run train` imprime `{ name, folder, accuracy }` e, se `models/published.txt` ainda não existir, grava nele a pasta da versão treinada.
- Na subida da API, se não houver versão publicada e `models/published.txt` existir, o .NET lê o `result.json` dessa pasta e chama `PublishVersion`.
- Um segundo treino cria `v2` e não troca a versão publicada.

## Non-goals

- OCR, upload, tela e a regra de trocar a versão publicada. A troca fica na spec 07.
- A lib abrir o SQL Server.
- Guardar `weights.bin` no banco.

## Capabilities

### New Capabilities

- `model-training`: a lib treina o classificador, grava os arquivos da versão e a API publica a primeira versão apontada por `models/published.txt`.

### Modified Capabilities

- Nenhuma. `GET /api/model` continua devolvendo `published: null` quando não há versão publicada, e devolvendo a ficha quando há. Esta change só passa a criar essa primeira ficha na subida, usando o `PublishVersion` que já existe. `api-health` continua exigindo o ping do Node.

## Impact

- Arquivos novos: `lib/src/features.js`, `lib/src/train.js`, `lib/src/modelIo.js`.
- Arquivos alterados: `lib/package.json`, `src/InvoiceRecognizer.Api/Program.cs`.
- Dependência npm: `@tensorflow/tfjs` `4.22.0`, estável, licença Apache-2.0. A release candidate `4.23.0-rc.0` não entra. Sem `@tensorflow/tfjs-node` e sem compilação nativa.
- `GET /api/model`, depois do treino e da subida, passa a mostrar a versão publicada. `GET /api/health` permanece.
