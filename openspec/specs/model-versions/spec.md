# model-versions Specification

## Purpose

Guarda no SQL Server local a ficha das versões do modelo e informa, pela API, qual versão está publicada.

## Requirements

### Requirement: Local database is created on first run
Na primeira execução, o sistema MUST criar o database `InvoiceRecognizer` na instância `localhost\SQLEXPRESS` quando ele ainda não existir, e MUST criar as tabelas `versions`, `invoices`, `products` e `corrections`. Uma execução seguinte MUST reutilizar o database e as tabelas já criados.

#### Scenario: Database does not exist yet
- **WHEN** a API sobe e o database `InvoiceRecognizer` não existe em `localhost\SQLEXPRESS`
- **THEN** o database passa a existir e `sys.tables` lista `corrections`, `invoices`, `products` e `versions`

#### Scenario: Database already exists
- **WHEN** a API sobe de novo e o database e as quatro tabelas já existem
- **THEN** a subida conclui e as tabelas não são recriadas

### Requirement: Version status allows only one published row
A tabela `versions` MUST aceitar somente os status `published` e `archived`. O sistema MUST impedir mais de uma linha com status `published`.

#### Scenario: Invalid status is rejected
- **WHEN** uma gravação tenta persistir uma versão com status diferente de `published` e de `archived`
- **THEN** o banco rejeita a gravação

#### Scenario: Second published version replaces the first
- **WHEN** já existe uma versão `published` e o processo registra outra versão como publicada
- **THEN** a anterior fica `archived`, a nova fica `published` e só uma linha tem status `published`

### Requirement: Published version is readable
`GET /api/model` em `http://localhost:4318` MUST responder `200`. Sem versão publicada, o corpo MUST ser `{ "published": null }`. Com uma versão publicada, o corpo MUST trazer `published` com `id`, `name`, `folder`, `accuracy` e `createdAt`. `createdAt` MUST ser uma string ISO-8601 em UTC, no formato `2026-12-02T23:00:00.000Z`. Os nomes das propriedades JSON MUST estar em camelCase.

#### Scenario: No published version
- **WHEN** um cliente chama `GET /api/model` e nenhuma versão está publicada
- **THEN** a resposta é `200` e o corpo é `{ "published": null }`

#### Scenario: One published version
- **WHEN** um cliente chama `GET /api/model` e existe uma versão publicada com id `1`, name `v1`, folder `models/electrolux-nota/v1` e accuracy `0.97`
- **THEN** a resposta é `200` e `published` contém esses valores, com `createdAt` em ISO-8601 UTC

### Requirement: Publishing records the folder pointer
Ao registrar uma versão publicada, o sistema MUST gravar o folder relativo à raiz do repositório em `models/published.txt` e MUST criar a pasta `models` se ela não existir. Subir a API e chamar `GET /api/model` sem registrar versão MUST NOT criar arquivo em `models/`.

#### Scenario: Version is published
- **WHEN** o processo registra como publicada a versão cujo folder é `models/electrolux-nota/v1`
- **THEN** `models/published.txt` existe na raiz do repositório e o conteúdo é esse folder

#### Scenario: Model route without a published version
- **WHEN** a API sobe e um cliente chama `GET /api/model` sem que nenhuma versão tenha sido registrada
- **THEN** não existe arquivo em `models/`

### Requirement: Weights stay out of the database
Nenhuma tabela MUST ter coluna `weights.bin` nem outro campo que guarde os pesos do modelo. `invoices`, `products` e `corrections` MUST existir e MUST permanecer vazias nesta change. O sistema MUST NOT criar `data\nota.db`.

#### Scenario: Schema after startup
- **WHEN** a API subiu e as tabelas foram criadas
- **THEN** nenhuma coluna se chama `weights.bin`, `invoices`, `products` e `corrections` não têm linhas, e o arquivo `data\nota.db` não existe

### Requirement: Node library does not open SQL Server
A lib Node MUST NOT abrir conexão com o SQL Server. O repositório MUST NOT gravar usuário nem senha de banco.

#### Scenario: Health and model after the database exists
- **WHEN** a API subiu, `GET /api/health` respondeu e `GET /api/model` respondeu
- **THEN** a lib Node não abriu o SQL Server e nenhum arquivo do repositório contém senha de banco

### Requirement: Health check still proves the Node bridge
Depois que o database existe, `GET /api/health` MUST continuar respondendo `200` com `status` igual a `ok` e `node` igual a `ok` somente depois do ping da ponte Node.

#### Scenario: Health after database bootstrap
- **WHEN** a API subiu, criou ou reutilizou o database, e um cliente chama `GET /api/health` com o Node disponível
- **THEN** a resposta é `200` e o corpo é `{ "status": "ok", "node": "ok" }`
