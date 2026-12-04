# Proposal

## Why

A prova de conceito ainda não tem processo para subir. Sem uma API .NET que chame a lib Node e responda, as specs seguintes (banco, treino, extração) não têm onde encaixar.

## What Changes

- Criar a solution e o projeto ASP.NET Core `InvoiceRecognizer.Api`, target `net10.0`, escutando só `http://localhost:4318`.
- Fixar o SDK estável da linha 10 em `global.json`, com `allowPrerelease: false`, para o build não usar o SDK 11 RC instalado na máquina.
- Ligar o Jering.Javascript.NodeJS `7.0.0` à pasta `lib`, com `ProjectPath` resolvido a partir da raiz do repositório (dois níveis acima do `.csproj`).
- Expor `GET /api/health`, que chama `ping` em `lib/bridge.cjs` e só responde `200` com `{ "status": "ok", "node": "ok" }` depois dessa chamada.
- Criar a lib mínima: `package.json` com nome `invoice-recognizer-lib` e `"type": "module"`, e `bridge.cjs` exportando `ping` no formato de callback do Jering.
- Ignorar `bin/`, `obj/`, `node_modules/`, `data/`, `uploads/` e `models/`.

## Non-goals

- Banco, treino, upload, tela e TensorFlow.js. O banco da spec 02 é o SQL Server Express em `localhost\SQLEXPRESS`, database `InvoiceRecognizer`, não SQLite. Esta change não conecta nele.
- OCR, modelo, `POST /api/invoices` e qualquer arquivo em `data/` ou `models/`.
- Devolver `ok` sem ter chamado a lib.

## Capabilities

### New Capabilities

- `api-health`: a API sobe na porta 4318 e prova a ponte com o Node pelo `GET /api/health`.

### Modified Capabilities

- Nenhuma. O inventário de specs do projeto está vazio.

## Impact

- Arquivos novos: `global.json`, `InvoiceRecognizerIA.sln`, `src/InvoiceRecognizer.Api/InvoiceRecognizer.Api.csproj`, `src/InvoiceRecognizer.Api/Program.cs`, `src/InvoiceRecognizer.Api/Properties/launchSettings.json`, `lib/package.json`, `lib/bridge.cjs`, `.gitignore`.
- Dependência NuGet: `Jering.Javascript.NodeJS` `7.0.0`. A lib ainda não tem dependência npm.
- Requisito de máquina: SDK .NET 10 estável (linha `10.0.x`) e Node.js 22 ou superior no `PATH`, porque o Jering procura o executável `node`.
- API local aberta, sem autenticação, como travado na visão.
