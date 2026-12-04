# Proposal

## Why

O classificador já está em disco e `models/published.txt` aponta para a versão publicada, mas a lib ainda só responde `ping`. Sem ler o texto, classificar as linhas e montar o JSON da nota, a API de cadastro da spec seguinte não tem o que gravar.

## What Changes

- A lib passa a ler um `.txt` ou uma imagem (`.png`, `.jpg`, `.jpeg`, `.webp`), classificar cada linha com o modelo apontado por `models/published.txt` e devolver chave, CNPJ, número, data, total e itens.
- `lib/bridge.cjs` exporta `extractInvoice`. O callback do Jering recebe o objeto. O `ping` permanece.
- `npm run verify` confere o fixture de texto `fixtures/sample-invoice.txt` e só encerra com código 0 se os campos e os dois itens baterem.
- Se `models/published.txt` não existir, a extração falha dizendo que não há modelo publicado.

## Non-goals

- Rota de upload, tela e gravação de nota ou produto no banco. Isso fica nas specs 05 e 06.
- Aceite por OCR de foto real. O OCR de uma imagem pode falhar; o aceite desta change é o fixture de texto.
- A lib abrir o SQL Server.
- Reensinar o modelo a partir da nota lida.

## Capabilities

### New Capabilities

- `invoice-extraction`: a lib lê a fonte, classifica as linhas com a versão publicada e devolve o JSON da nota, conferido pelo fixture de texto.

### Modified Capabilities

- Nenhuma. `api-health` continua exigindo o ping. `model-training` e `model-versions` continuam donos do treino, do ponteiro e da ficha. Esta change só lê `models/published.txt` e os arquivos da pasta apontada.

## Impact

- Arquivos novos: `lib/src/parseInvoice.js`, `lib/src/extract.js`, `lib/src/verify-extraction.js`, `fixtures/sample-invoice.txt`.
- Arquivos alterados: `lib/bridge.cjs`, `lib/package.json`.
- Dependência npm: `tesseract.js` `7.0.0`, estável, licença Apache-2.0. Sem rota HTTP nova. `GET /api/health` e `GET /api/model` permanecem.
