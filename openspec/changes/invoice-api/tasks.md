# Tasks

## 1. Gravação da nota

- [ ] 1.1 Em `src/InvoiceRecognizer.Api/InvoiceDb.cs`, adicionar `InsertInvoice(string filePath, int versionId, string ocrText, string json)` e a leitura da nota por id. O insert usa parâmetros, grava `file_path`, `version_id`, `ocr_text`, `json` e `created_at` em UTC, e devolve o id com `OUTPUT INSERTED.id`. Não alterar o `CREATE TABLE` e não acrescentar coluna de peso. Verificar que esses métodos estão no arquivo e que ele não referencia a lib Node.

## 2. Rotas

- [ ] 2.1 Em `src/InvoiceRecognizer.Api/Program.cs`, criar `uploads/` na subida com `Directory.CreateDirectory` na raiz já calculada do repositório. Verificar que o caminho junta `repoRoot` e `uploads`, e não a pasta do csproj.

- [ ] 2.2 No mesmo `Program.cs`, mapear `POST /api/invoices` com `DisableAntiforgery` e o campo `file`. Sem versão publicada, responder `409` e `{ "error": "nenhum modelo publicado" }` sem copiar arquivo para `uploads/`. Com versão publicada, responder `400` e `{ "error": "envie uma imagem png, jpg ou webp" }` quando o arquivo faltar, tiver 0 bytes, passar de 8388608 bytes, ou o tipo, sem parâmetros e sem distinguir maiúsculas, não for `image/png`, `image/jpeg` nem `image/webp`. Verificar que os dois textos estão exatamente assim e que `GET /api/health` e `GET /api/model` continuam no arquivo.

- [ ] 2.3 No mesmo `Program.cs`, gravar a imagem em `uploads/` com nome de GUID e a extensão original em minúsculas. Sem extensão, usar `.png`, `.jpg` ou `.webp` conforme o tipo. O caminho guardado usa `/`. Chamar `extractInvoice` em `bridge.cjs` com o caminho absoluto, inserir a linha e responder `201` com `invoiceId` e o objeto da lib. Se a extração falhar, responder `500` e não inserir. Mapear `GET /api/invoices/{id}`: `200` com o JSON guardado mais `invoiceId`, ou `404`. Não chamar `PublishVersion` nem treino. Na raiz, `dotnet build src/InvoiceRecognizer.Api` termina sem erro.

## 3. Verificação

- [ ] 3.1 Na raiz do repositório, em PowerShell, com versão publicada e a API no ar (`dotnet run --project src/InvoiceRecognizer.Api`), executar `Invoke-WebRequest http://localhost:4318/api/invoices -Method POST`. Esse chamado responde `400`. Enviar uma imagem `png`, `jpg` ou `webp` no campo `file`. A resposta traz `invoiceId`, e `GET /api/invoices/{invoiceId}` devolve o mesmo conteúdo. Um segundo envio devolve o mesmo `version`. `GET /api/health` e `GET /api/model` continuam respondendo. O OCR de uma foto real pode vir incompleto. O contrato da rota é o aceite.
