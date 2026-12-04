# Proposal

## Why

A API sobe e prova a ponte com o Node, mas ainda não tem onde guardar a ficha da versão do modelo. Sem o database e as tabelas, a spec de treino não tem onde registrar qual versão está publicada.

## What Changes

- Na primeira execução, a API cria o database `InvoiceRecognizer` em `localhost\SQLEXPRESS` se ele não existir, e em seguida cria as tabelas `versions`, `invoices`, `products` e `corrections`.
- Guardar a connection string em `appsettings.json`, com autenticação do Windows e sem senha.
- Adicionar `Microsoft.Data.SqlClient` `8.0.0` e a classe `InvoiceDb`, com `GetPublishedVersion`, `ArchivePublished`, `PublishVersion` e `ListVersions` já implementados.
- `PublishVersion` arquiva a versão publicada anterior, insere a nova com status `published` e grava a pasta em `models/published.txt`.
- Expor `GET /api/model`. Sem versão publicada, a resposta é `200` com `{ "published": null }`.

## Non-goals

- Treino, leitura de imagem, produtos e correções preenchidos por API. As tabelas `invoices`, `products` e `corrections` ficam criadas e vazias.
- `weights.bin` como coluna. Os pesos continuam fora do banco.
- Arquivo `data\nota.db` ou qualquer uso de SQLite.
- A lib Node abrindo o SQL Server.
- Publicar uma versão nesta change. O treino é a spec seguinte, então `GET /api/model` continua com `published` nulo.

## Capabilities

### New Capabilities

- `model-versions`: o database nasce na instância local, a ficha da versão fica no SQL Server e `GET /api/model` informa a versão publicada.

### Modified Capabilities

- Nenhuma. `api-health` continua exigindo o ping do Node e a ausência de arquivo em `data/` e `models/` depois do health check. O database desta change é o SQL Server, não um arquivo do repositório, e a pasta `models/` só nasce quando `PublishVersion` é chamado.

## Impact

- Arquivos alterados: `src/InvoiceRecognizer.Api/Program.cs`, `src/InvoiceRecognizer.Api/InvoiceRecognizer.Api.csproj`, `src/InvoiceRecognizer.Api/appsettings.json`.
- Arquivo novo: `src/InvoiceRecognizer.Api/InvoiceDb.cs`.
- Dependência NuGet: `Microsoft.Data.SqlClient` `8.0.0` (estável, MIT, TFM `net10.0`).
- Sistema externo: SQL Server 2022 Express já instalado, instância `localhost\SQLEXPRESS`, database `InvoiceRecognizer`.
- `GET /api/health` permanece. A rota nova é `GET /api/model`.
