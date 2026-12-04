# Spec 05 — API para clientes

Qualquer cliente envia a foto da nota para o backend .NET e recebe o JSON. O .NET grava o arquivo, chama `extractInvoice` pelo Jering e registra a extração no banco.

## Pré-requisito

`npm run verify` da spec 04 passa, com a API parada ou no ar. A versão publicada existe.

## Arquivos desta spec

```text
src/InvoiceRecognizer.Api/Program.cs
src/InvoiceRecognizer.Api/InvoiceDb.cs
```

## Gravação

Crie `uploads/` na raiz do repositório, na subida. O nome do arquivo salvo é aleatório, mantendo a extensão original. Não use o nome enviado pelo cliente como caminho.

`InsertInvoice(filePath, versionId, ocrText, json)` grava na tabela `invoices` e devolve o id. `filePath` é o caminho relativo à raiz.

## POST /api/invoices

`multipart/form-data`, campo `file`. Aceite `image/png`, `image/jpeg` e `image/webp`, até 8 MB.

O endpoint:

1. Recusa a requisição se não houver versão publicada, com `409` e `{ "error": "nenhum modelo publicado" }`.
2. Grava a imagem.
3. Chama `extractInvoice` no `bridge.cjs`, passando o caminho absoluto do arquivo.
4. Grava a nota com o id da versão publicada.
5. Responde `201`:

```json
{
  "invoiceId": 1,
  "version": "v1",
  "averageConfidence": 0.0,
  "fields": {},
  "items": [],
  "ocrText": ""
}
```

Os campos são os que a lib devolveu. `invoiceId` é o id gravado.

Sem arquivo, ou tipo inválido: `400` com `{ "error": "envie uma imagem png, jpg ou webp" }`.

## GET /api/invoices/{id}

Devolve o JSON guardado mais `invoiceId` e `version`. `404` se o id não existir.

## Fora desta spec

Tela, cadastro de produto e correção. Não retreine ao receber a nota.

## Como verificar

Com a API no ar:

```powershell
Invoke-WebRequest http://localhost:4318/api/invoices -Method POST
```

Esse chamado responde `400`.

Com uma imagem `png`, `jpg` ou `webp`, a resposta traz `invoiceId`. Um segundo `GET /api/invoices/{invoiceId}` devolve o mesmo conteúdo. O OCR de uma foto real pode vir incompleto. O contrato da rota é o aceite.

## Critérios de aceite

- Quem chama a rota é o .NET. A lib não abre porta HTTP.
- Duas chamadas seguidas usam a mesma versão publicada.
- A linha em `invoices` guarda o caminho do arquivo, o id da versão, o texto do OCR e o JSON.
- O arquivo fica em `uploads/` com nome que o cliente não escolheu.
- `GET /api/health` e `GET /api/model` continuam funcionando.
