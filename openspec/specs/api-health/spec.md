# api-health Specification

## Purpose

Prova que a API local está no ar e que o processo Node respondeu antes de a rota devolver sucesso.

## Requirements

### Requirement: Health check calls the Node bridge
O sistema MUST expor `GET /api/health` em `http://localhost:4318`. O tratamento da rota MUST chamar a exportação de ping da ponte Node e MUST responder `200` com `status` igual a `ok` e `node` igual a `ok` somente depois que essa chamada devolver sucesso.

#### Scenario: Successful health check
- **WHEN** um cliente chama `GET http://localhost:4318/api/health` e o ping da ponte Node devolve sucesso
- **THEN** a resposta é `200` e o corpo é `{ "status": "ok", "node": "ok" }`

#### Scenario: Node does not answer
- **WHEN** um cliente chama `GET /api/health` e a ponte Node não devolve um ping bem-sucedido
- **THEN** a requisição falha e o corpo não é um sucesso com `node` igual a `ok`

### Requirement: Bridge survives process restart
O sistema MUST chamar a ponte Node de novo a cada processo da API. Reiniciar o processo MUST continuar produzindo o mesmo sucesso no health check.

#### Scenario: API stopped and started again
- **WHEN** o processo da API é parado e iniciado outra vez, com o Node disponível
- **THEN** `GET /api/health` chama a ponte de novo e responde `200` com `status` igual a `ok` e `node` igual a `ok`

### Requirement: Skeleton creates no model or database files
Subir a API e consultar o health check MUST NOT criar arquivo em `data/` nem em `models/` na raiz do repositório.

#### Scenario: After a successful health check
- **WHEN** a API subiu e `GET /api/health` respondeu com sucesso
- **THEN** não existe arquivo em `data/` nem em `models/`
