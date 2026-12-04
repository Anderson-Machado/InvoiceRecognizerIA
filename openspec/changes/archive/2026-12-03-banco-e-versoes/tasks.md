# Tasks

## 1. Pacote e connection string

- [x] 1.1 Em `src/InvoiceRecognizer.Api/InvoiceRecognizer.Api.csproj`, adicionar `Microsoft.Data.SqlClient` versão `8.0.0`. Verificar com `dotnet build src/InvoiceRecognizer.Api` na raiz. O csproj não pode citar `Microsoft.Data.Sqlite` nem versão preview.
- [x] 1.2 Em `src/InvoiceRecognizer.Api/appsettings.json`, gravar `ConnectionStrings:InvoiceRecognizer` com `Server=localhost\SQLEXPRESS;Database=InvoiceRecognizer;Trusted_Connection=True;Encrypt=True;TrustServerCertificate=True`. Verificar que o arquivo não contém `Password` nem `User ID`.

## 2. Banco e versões

- [x] 2.1 Criar `src/InvoiceRecognizer.Api/InvoiceDb.cs` com a garantia do schema: conexão em `master` para criar `InvoiceRecognizer` só se `sys.databases` não tiver esse nome, e cada `CREATE TABLE` de `versions`, `invoices`, `products` e `corrections` só quando `OBJECT_ID` for nulo. `versions` leva o `CHECK` de `published` e `archived` e o índice filtrado único `UX_versions_one_published`. Verificar que o arquivo não declara coluna `weights.bin` nem referencia SQLite.
- [x] 2.2 No mesmo `InvoiceDb.cs`, implementar `GetPublishedVersion`, `ArchivePublished`, `PublishVersion` e `ListVersions`. `PublishVersion` arquiva a publicada anterior e insere a nova com status `published` na mesma transação; depois grava o folder em `models/published.txt`, criando `models/` se precisar. A raiz é a do repositório. Verificar que esses quatro métodos estão no arquivo e que `GET` futuro não é o lugar dessa escrita.

## 3. Rota

- [x] 3.1 Em `src/InvoiceRecognizer.Api/Program.cs`, garantir o schema antes de `app.Run` e expor `GET /api/model`. Sem linha `published`, responder `200` com `{ "published": null }`. Manter `GET /api/health` chamando o ping do Node. Verificar que a subida e `GET /api/model` não chamam `PublishVersion` e não criam arquivo em `models/`.

## 4. Verificação

- [x] 4.1 Na raiz do repositório, em PowerShell, reiniciar a API com `dotnet run --project src/InvoiceRecognizer.Api`. Chamar `Invoke-RestMethod http://localhost:4318/api/model` e confirmar `published: null`. Chamar `Invoke-RestMethod http://localhost:4318/api/health` e confirmar `node: ok`. Conferir as tabelas com `sqlcmd -S localhost\SQLEXPRESS -E -d InvoiceRecognizer -Q "SELECT name FROM sys.tables ORDER BY name"`. Confirmar que `data\nota.db` não existe e que não há arquivo em `models/`.
