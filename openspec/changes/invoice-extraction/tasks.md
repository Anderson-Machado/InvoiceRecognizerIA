# Tasks

## 1. Dependência e fixture

- [x] 1.1 Em `lib/package.json`, adicionar `tesseract.js` versão `7.0.0` e o script `verify` com `node src/verify-extraction.js`. Verificar que o arquivo não cita versão `rc`.

## 2. Leitura e parser

- [x] 2.1 Criar `fixtures/sample-invoice.txt` com as linhas da spec, sem a linha de marca. Verificar que a chave tem 44 dígitos e que os dois itens estão no arquivo.
- [x] 2.2 Criar `lib/src/parseInvoice.js` exportando `parseInvoice`. Chave, CNPJ, número, data e total saem da linha do rótulo correspondente. Item só nasce de linha `item`: código, descrição, quantidade, valor e a confiança da linha. Campo ausente fica `null` e, sem item, `items` é `[]`. Verificar que o arquivo não abre o SQL Server.
- [x] 2.3 Criar `lib/src/extract.js` exportando `extractText` e `extractInvoice`. `.txt` é lido do arquivo. Imagem `.png`, `.jpg`, `.jpeg` ou `.webp` usa `tesseract.js` em `por` com cache em `data/tess`. Sem `models/published.txt`, a chamada falha com `Não há modelo publicado.` A resposta traz `version`, `averageConfidence` e `ocrText`, e não altera o ponteiro. Verificar que o arquivo não referencia SQL Server.

## 3. Ponte e verificação

- [x] 3.1 Em `lib/bridge.cjs`, manter `ping` e exportar `extractInvoice`. O callback recebe o objeto no sucesso. O módulo ESM entra por `import()`. Verificar que `ping` continua devolvendo `ok`.
- [x] 3.2 Criar `lib/src/verify-extraction.js` para rodar a extração em `../fixtures/sample-invoice.txt` e encerrar com código 0 só quando chave, CNPJ, número, data, total e os dois itens baterem, com a versão da pasta publicada e sem a linha de endereço em `items`.

## 4. Verificação

- [x] 4.1 Na raiz do repositório, em PowerShell: `cd lib` e `npm run verify`. Se o modelo publicado ainda tiver entrada de 46, apagar `models/invoice-note` e `models/published.txt`, rodar `npm run train` e então `npm run verify`. O script termina com código 0.
