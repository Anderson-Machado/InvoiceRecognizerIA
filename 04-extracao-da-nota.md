# Spec 04 — Extração da nota

A lib lê uma imagem ou um texto, classifica as linhas com o modelo apontado por `models/published.txt` e devolve o JSON da nota. Ainda sem rota HTTP.

## Pré-requisito

A spec 03 publicou uma versão. `models/published.txt` contém a pasta dela.

## Arquivos desta spec

```text
lib/src/parseInvoice.js
lib/src/extract.js
lib/src/verify-extraction.js
lib/bridge.cjs
lib/package.json
fixtures/sample-invoice.txt
```

Dependência nova da lib: `tesseract.js`. Script `verify`: `node src/verify-extraction.js`.

## Fixture

`fixtures/sample-invoice.txt`, na raiz do repositório, com estas linhas e uma chave fictícia de 44 dígitos:

```text
ELECTROLUX
CNPJ 12.345.678/0001-90
NF-e 000123456
Emissao 15/03/2026
CHAVE 35260300000000000100550010001234561000000000
A12345678 FILTRO DE AGUA 2 89,90
B98765432 RELE DE PARTIDA 1 45,00
VALOR TOTAL 224,80
Rua das Industrias 100
```

## Parser

`parseInvoice(classifiedLines)` recebe `{ text, label, confidence }[]` e devolve:

```json
{
  "fields": {
    "accessKey": "35260300000000000100550010001234561000000000",
    "issuerTaxId": "12.345.678/0001-90",
    "number": "000123456",
    "issueDate": "15/03/2026",
    "totalAmount": 224.8
  },
  "items": [
    { "code": "A12345678", "description": "FILTRO DE AGUA", "quantity": 2, "amount": 89.9, "confidence": 0 },
    { "code": "B98765432", "description": "RELE DE PARTIDA", "quantity": 1, "amount": 45, "confidence": 0 }
  ]
}
```

Regras:

- Chave: 44 dígitos seguidos, ignorando espaços no meio.
- CNPJ: padrão `99.999.999/9999-99`.
- Número: dígitos depois de `nf-e` ou `nº`.
- Data: `dd/mm/aaaa`.
- Total: último valor monetário da linha classificada como `total`. Converta `224,80` para número `224.8`.
- Item: primeiro token é o código, o último valor monetário é o valor unitário, o inteiro imediatamente anterior a esse valor é a quantidade, o miolo é a descrição.

`confidence` do item é a confiança da linha. Campo ausente fica `null`. Lista de itens vazia é `[]`.

## Extração

`extractText(source)` em `lib/src/extract.js`:

- se `source` terminar em `.txt`, leia o arquivo
- se for imagem (`.png`, `.jpg`, `.jpeg`, `.webp`), rode `tesseract.js` com `por` e cache em `data/tess`, na raiz do repositório

`extractInvoice(source)`:

1. Lê `models/published.txt`. Se o arquivo não existir, falha com uma mensagem dizendo que não há modelo publicado.
2. Lê o texto.
3. Quebra em linhas não vazias.
4. Carrega o modelo dessa pasta com `lib/src/modelIo.js`.
5. Classifica cada linha com o vetor de `lib/src/features.js`.
6. Chama o parser.
7. Devolve o JSON do parser mais `version` (nome da pasta, por exemplo `v1`), `averageConfidence` (média das confianças das linhas usadas) e `ocrText`.

`lib/bridge.cjs` exporta `extractInvoice`. O callback do Jering recebe o objeto. O módulo ESM entra por `import()`.

Não grave nota nem produto nesta spec. A lib continua sem abrir o SQL Server.

## Script

Na pasta `lib`, `npm run verify` executa `src/verify-extraction.js` em `../fixtures/sample-invoice.txt` e encerra com código 0 só se os campos e os dois itens baterem com o JSON acima.

## Fora desta spec

Rota de upload, tela e gravação no banco. O OCR de uma foto real pode falhar. O aceite desta spec é o fixture de texto.

## Como verificar

```powershell
cd lib
npm run verify
```

## Critérios de aceite

- O script termina com código 0 no fixture.
- Chave, CNPJ, número, data, total e os dois itens saem com os valores acima.
- A versão usada é a pasta escrita em `models/published.txt`.
- Nenhuma linha da classe `other` vira item.
