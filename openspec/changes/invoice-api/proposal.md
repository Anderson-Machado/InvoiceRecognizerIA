# Proposal

## Why

A lib já devolve o JSON da nota por `extractInvoice`, mas o cliente ainda não tem como enviar a foto. O backend .NET precisa gravar a imagem, chamar essa função e registrar a extração para o cliente ler o resultado.

## What Changes

- Na subida, a API cria `uploads/` na raiz do repositório.
- `POST /api/invoices` recebe `multipart/form-data` no campo `file`. Aceita `image/png`, `image/jpeg` e `image/webp`, até 8 MB.
- Sem arquivo ou com tipo inválido: `400` e `{ "error": "envie uma imagem png, jpg ou webp" }`.
- Sem versão publicada: `409` e `{ "error": "nenhum modelo publicado" }`, antes de gravar o arquivo.
- O arquivo salvo tem nome aleatório e conserva a extensão original. O caminho gravado é relativo à raiz. O nome enviado pelo cliente não vira caminho.
- A API chama `extractInvoice` em `lib/bridge.cjs` com o caminho absoluto do arquivo. Quem abre a porta HTTP é o .NET.
- `InsertInvoice(filePath, versionId, ocrText, json)` grava a linha em `invoices` e devolve o id.
- A resposta `201` traz `invoiceId` e o objeto que a lib devolveu: `version`, `averageConfidence`, `fields`, `items` e `ocrText`.
- `GET /api/invoices/{id}` devolve o JSON guardado mais `invoiceId` e `version`. Id inexistente: `404`.
- Duas chamadas seguidas usam a mesma versão publicada. Receber a nota não reensina o modelo.
- `GET /api/health` e `GET /api/model` continuam como estão.

Premissas, porque a spec de origem não fecha estes casos:

- Arquivo acima de 8 MB recebe o mesmo `400` e o mesmo texto `envie uma imagem png, jpg ou webp`.
- Se o nome original não tiver extensão, ela sai do tipo aceito: `.png`, `.jpg` para `image/jpeg`, ou `.webp`.
- Se a extração falhar depois que o arquivo foi gravado, a API não insere linha e não responde `201`. O arquivo pode permanecer em `uploads/`.
- A frase da spec `model-versions` que manda `invoices`, `products` e `corrections` ficarem vazias pertence à change do banco. Esta change grava só `invoices`. Não muda `GET /api/model`, o limite de uma versão `published` nem a proibição de pesos no SQL. `products` e `corrections` não recebem linha.

## Non-goals

- Tela.
- Cadastro de produto.
- Correção.
- Retreino ao receber a nota.

## Capabilities

### New Capabilities

- `invoice-api`: o cliente envia a imagem, o .NET chama `extractInvoice`, grava a extração e devolve o JSON.

### Modified Capabilities

- Nenhuma. `api-health` continua exigindo o ping. `model-versions` continua dono da ficha e de `GET /api/model`. `model-training` continua dono do treino e do ponteiro. A função `extractInvoice` já está em `lib/bridge.cjs` e `lib/src/extract.js` no main (`5de98b4`); esta change só a chama. A lib não abre o SQL Server.

## Impact

- Arquivos alterados: `src/InvoiceRecognizer.Api/Program.cs` e `src/InvoiceRecognizer.Api/InvoiceDb.cs`.
- Diretório de runtime: `uploads/` na raiz. A tabela `invoices` passa a receber linha.
- Dependência já presente: ponte `Jering.Javascript.NodeJS` `7.0.0` e `extractInvoice`. Sem pacote novo. Porta `4318`. Sem autenticação.
- Pré-requisito da spec de origem: `npm run verify` em `lib` passa, com a API parada ou no ar, e existe versão publicada.
