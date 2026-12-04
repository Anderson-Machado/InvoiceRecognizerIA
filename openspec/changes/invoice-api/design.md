# Design

## Context

`Program.cs` já calcula a raiz do repositório, sobe o banco e expõe só `GET /api/health` e `GET /api/model` na porta `4318`. `InvoiceDb` cria a tabela `invoices`, com `file_path`, `version_id`, `ocr_text`, `json` e `created_at`, e ainda não insere nem lê nota. `extractInvoice` já está em `lib/bridge.cjs` e `lib/src/extract.js`: o callback vem primeiro, o caminho da fonte vem depois, e o sucesso sai em `callback(null, valor)`. Ver `proposal.md` para a motivação. Os requisitos observáveis estão na spec `invoice-api`.

A stack não muda: ASP.NET Core `net10.0`, `Jering.Javascript.NodeJS` `7.0.0`, SQL Server `localhost\SQLEXPRESS`, database `InvoiceRecognizer`, sem autenticação. A lib não abre o banco. O vetor da linha continua com 45 entradas. Esta change não edita a lib.

## Goals / Non-Goals

**Goals:**

- O handler e a gravação cabem em `Program.cs` e `InvoiceDb.cs`.
- A checagem da versão publicada acontece antes de copiar o arquivo para `uploads/`.
- O JSON da extração passa para a resposta sem ser reinterpretado. `invoiceId` é o id da linha.

**Non-Goals:**

- Arquivo novo de código, pacote NuGet novo, ou alteração de `lib/bridge.cjs`, `lib/src/extract.js` e `lib/src/features.js`.
- Rota de produto, rota de correção, tela e treino.
- Apagar `uploads/` quando a extração falha.

## Decisions

### A subida garante `uploads/`

Depois de resolver `repoRoot`, `Directory.CreateDirectory` cria `uploads/` na raiz. O mesmo diretório é o destino do arquivo. A tabela não muda: as colunas já existem e nenhuma delas guarda peso do modelo.

Alternativa considerada: criar o diretório só no primeiro `POST`. Foi descartada porque a spec exige o diretório na subida.

### `409` antes do arquivo, `400` só com versão publicada

A primeira linha do handler chama `GetPublishedVersion`. Sem linha `published`, a resposta é `409` com `{ "error": "nenhum modelo publicado" }`, mesmo sem arquivo. Nada é copiado para `uploads/`. O binder do multipart pode usar a pasta temporária do ASP.NET Core. Isso não conta como arquivo da nota.

Com versão publicada, o campo `file` é recusado com `400` e `{ "error": "envie uma imagem png, jpg ou webp" }` quando falta, tem 0 bytes, passa de 8388608 bytes, ou o tipo, sem parâmetros e sem distinguir maiúsculas, não é `image/png`, `image/jpeg` nem `image/webp`. O limite do Kestrel permanece o padrão. O caso de 8388609 bytes chega ao handler e recebe esse `400`. Um corpo que o host recusar antes do handler não ganha outro contrato.

O endpoint chama `DisableAntiforgery`. A API não tem autenticação, e o `POST` sem arquivo da spec não manda token. Sem isso, o filtro de formulário responderia antes da mensagem em português.

Alternativa considerada: responder `413` acima de 8 MiB. Foi descartada porque a spec fixa `400` e o texto `envie uma imagem png, jpg ou webp`.

### O nome salvo não é o nome do cliente

O arquivo é `uploads/` mais 32 caracteres hexadecimais de um GUID, com a extensão original em minúsculas. A extensão sai só de `Path.GetExtension`. O nome enviado não entra no caminho. Sem extensão, o tipo aceito define `.png`, `.jpg` ou `.webp`. O caminho gravado usa `/`, por exemplo `uploads/a1b2c3d4e5f64789a0b1c2d3e4f56789.png`. A cópia usa o stream de `IFormFile`, sem carregar a imagem inteira num `byte[]`.

Alternativa considerada: prefixar o nome do cliente com o GUID. Foi descartada porque o nome escolhido pelo cliente não pode ser o caminho.

### A ponte devolve o objeto e o banco guarda a linha

`InvokeFromFileAsync<JsonElement>("bridge.cjs", "extractInvoice", caminhoAbsoluto)` repete o formato do `ping`: arquivo `bridge.cjs`, nome da exportação, e o argumento depois do callback. O caminho é absoluto, dentro de `uploads/`.

`InsertInvoice(filePath, versionId, ocrText, json)` insere com parâmetros e devolve o id por `OUTPUT INSERTED.id`. `version_id` é o id de `GetPublishedVersion`. `ocr_text` é a propriedade `ocrText`. `json` é o objeto da extração, sem `invoiceId`. `created_at` recebe `DateTimeOffset.UtcNow` porque a coluna já é `NOT NULL`. Esse instante não vai na resposta HTTP.

Se a ponte lançar, o `JsonElement` não for objeto, ou faltarem `version`, `averageConfidence`, `fields`, `items` ou `ocrText`, a resposta não é `201` e a linha não é inserida. O status desse caso é `500`. O arquivo já copiado fica em `uploads/`.

A resposta `201` é o objeto guardado mais `invoiceId`. `GET /api/invoices/{id}` lê a linha, devolve `404` se o id não existir, e no `200` recoloca `invoiceId` sobre o JSON guardado. `version` continua o valor que a lib gravou. O handler não chama `PublishVersion` nem o treino, então duas requisições seguidas leem a mesma versão.

Alternativa considerada: montar `fields` de novo no .NET. Foi descartada porque a spec manda devolver o que a lib devolveu.

## Risks / Trade-offs

- [OCR de foto real incompleto] → o aceite é `invoiceId` no `201` e o mesmo corpo no `GET`. Os campos não são preenchidos de novo no .NET.
- [A extração falha depois da cópia] → `500`, sem linha. O arquivo permanece. A próxima tentativa gera outro nome.
- [Host recusa um corpo muito acima de 8 MiB] → o handler não vê essa requisição. O caso exigido, 8388609 bytes, continua sendo `400` nosso. Não se aumenta o limite do Kestrel.
- [`published.txt` e a linha `published` divergirem] → o id gravado vem do banco e o `version` do JSON vem da lib, que lê o ponteiro. Esta change não publica nem treina. O par já é alinhado na subida atual.
- [A spec `model-versions` ainda fala em tabelas vazias na change do banco] → aqui só `invoices` recebe linha. `products` e `corrections` não recebem. Nenhum peso entra no SQL.
- [Vetor da linha] → `lib/src/features.js` não é editado. A entrada continua com 45 posições. Esta change não roda treino e não regrava `models/invoice-note/vN/`.

## Migration Plan

Não há pacote novo nem `ALTER TABLE`. Reiniciar a API cria `uploads/` e passa a servir as duas rotas. Para desfazer, restaurar `Program.cs` e `InvoiceDb.cs`. Linhas já gravadas e arquivos já copiados podem ficar. A tabela `invoices` não é apagada, porque ela já existia.
