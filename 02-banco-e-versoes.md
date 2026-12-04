# Spec 02 — Banco e versões

Cria o banco no SQL Server Express desta máquina e a ficha da versão do modelo, no processo .NET. Os pesos continuam fora do banco. Nesta spec ainda não há treino.

## Pré-requisito

A spec 01 sobe e `GET /api/health` devolve `node: ok`.

## Arquivos desta spec

```text
src/InvoiceRecognizer.Api/InvoiceDb.cs
src/InvoiceRecognizer.Api/Program.cs
src/InvoiceRecognizer.Api/InvoiceRecognizer.Api.csproj
src/InvoiceRecognizer.Api/appsettings.json
```

Pacote NuGet: `Microsoft.Data.SqlClient` versão estável `8.0.0`. Não use `Microsoft.Data.Sqlite`.

Instância já instalada e em execução: `localhost\SQLEXPRESS`, SQL Server 2022 Express, edição Express, versão `16.0.1000.6`.

Na primeira execução a API cria o database `InvoiceRecognizer` se ele não existir, e em seguida cria as tabelas. A connection string fica em `appsettings.json`, com autenticação do Windows e sem senha:

```text
Server=localhost\SQLEXPRESS;Database=InvoiceRecognizer;Trusted_Connection=True;Encrypt=True;TrustServerCertificate=True
```

`TrustServerCertificate=True` vale só para este Express local, que não tem um certificado confiável. Não grave usuário nem senha no repositório. Não crie `data\nota.db`.

## Tabelas

O SQL Server 2022 não tem `CREATE TABLE IF NOT EXISTS`. Crie cada tabela só quando `OBJECT_ID` for nulo.

```sql
CREATE TABLE dbo.versions (
  id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  name NVARCHAR(32) NOT NULL,
  folder NVARCHAR(260) NOT NULL,
  status NVARCHAR(20) NOT NULL,
  accuracy FLOAT NULL,
  created_at DATETIMEOFFSET NOT NULL,
  CONSTRAINT CK_versions_status CHECK (status IN (N'published', N'archived'))
);

CREATE UNIQUE INDEX UX_versions_one_published
  ON dbo.versions(status)
  WHERE status = N'published';

CREATE TABLE dbo.invoices (
  id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  file_path NVARCHAR(260) NOT NULL,
  version_id INT NULL,
  ocr_text NVARCHAR(MAX) NULL,
  json NVARCHAR(MAX) NOT NULL,
  created_at DATETIMEOFFSET NOT NULL
);

CREATE TABLE dbo.products (
  id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  invoice_id INT NOT NULL,
  code NVARCHAR(64) NOT NULL,
  description NVARCHAR(400) NOT NULL,
  quantity FLOAT NOT NULL,
  amount FLOAT NOT NULL,
  created_at DATETIMEOFFSET NOT NULL
);

CREATE TABLE dbo.corrections (
  id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  invoice_id INT NOT NULL,
  json NVARCHAR(MAX) NOT NULL,
  created_at DATETIMEOFFSET NOT NULL
);
```

`status` só aceita `published` ou `archived`. O índice filtrado garante no máximo uma linha `published`. `createdAt` na API é uma string ISO-8601 em UTC, como `2026-12-02T23:00:00.000Z`.

`InvoiceDb` expõe, já implementados:

- `GetPublishedVersion()`
- `ArchivePublished()`
- `PublishVersion(name, folder, accuracy)`
- `ListVersions()`

`PublishVersion` arquiva a versão publicada anterior, insere a nova com status `published` e grava a pasta em `models/published.txt`. Crie a pasta `models` se ela não existir. `folder` é relativa à raiz do repositório, por exemplo `models/electrolux-nota/v1`.

## API

`GET /api/model`

Sem versão publicada, responda `200`:

```json
{ "published": null }
```

Quando existir uma publicada, responda:

```json
{
  "published": {
    "id": 1,
    "name": "v1",
    "folder": "models/electrolux-nota/v1",
    "accuracy": 0.97,
    "createdAt": "2026-12-02T23:00:00.000Z"
  }
}
```

Nesta spec o campo continua `null`, porque o treino é a spec 03. As propriedades C# saem em camelCase.

## Fora desta spec

Treino, leitura de imagem, produtos e correções preenchidos por API. As tabelas `invoices`, `products` e `corrections` ficam criadas e vazias.

## Como verificar

Reinicie a API e chame:

```powershell
Invoke-RestMethod http://localhost:4318/api/model
```

Confira o database no Express:

```powershell
sqlcmd -S localhost\SQLEXPRESS -E -d InvoiceRecognizer -Q "SELECT name FROM sys.tables ORDER BY name"
```

## Critérios de aceite

- `GET /api/health` continua com `node: ok`.
- `GET /api/model` devolve `published: null`.
- O database `InvoiceRecognizer` nasce sozinho na instância `localhost\SQLEXPRESS`.
- Não existe `data\nota.db`.
- `weights.bin` não é coluna de tabela nenhuma.
- A lib Node não abre o SQL Server.
