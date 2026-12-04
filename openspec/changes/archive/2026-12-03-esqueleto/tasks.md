# Tasks

## 1. Lib Node

- [x] 1.1 Criar `lib/package.json` com `"name": "invoice-recognizer-lib"` e `"type": "module"`, sem dependência npm. Verificar que o arquivo não cita TensorFlow nem OCR.
- [x] 1.2 Criar `lib/bridge.cjs` exportando `ping` com o primeiro argumento como callback e sucesso em `callback(null, 'ok')`. Verificar que o arquivo contém essa exportação.

## 2. Projeto .NET

- [x] 2.1 Criar `global.json` na raiz com SDK `10.0.402`, `rollForward: latestFeature` e `allowPrerelease: false`. Criar `InvoiceRecognizerIA.sln` e `src/InvoiceRecognizer.Api/InvoiceRecognizer.Api.csproj` com target `net10.0` e o pacote `Jering.Javascript.NodeJS` versão `7.0.0`. Na raiz, `dotnet --version` precisa começar com `10.0` e não pode ser pré-lançamento. Verificar com `dotnet build src/InvoiceRecognizer.Api`.
- [x] 2.2 Criar `src/InvoiceRecognizer.Api/Properties/launchSettings.json` apenas com `http://localhost:4318`. Verificar que o arquivo não declara perfil HTTPS.
- [x] 2.3 Criar `.gitignore` ignorando `bin/`, `obj/`, `node_modules/`, `data/`, `uploads/` e `models/`. Verificar que essas entradas estão no arquivo.

## 3. Ponte e rota

- [x] 3.1 Em `src/InvoiceRecognizer.Api/Program.cs`, registrar o Jering com `ProjectPath` em `<raiz>/lib`, resolvendo a raiz como dois níveis acima do content root do `.csproj`. `GET /api/health` chama `ping` de `bridge.cjs` e só então responde `{ "status": "ok", "node": "ok" }`. Verificar que o código não devolve `ok` sem essa chamada e que não cria arquivo em `data/` nem em `models/`.

## 4. Verificação

- [x] 4.1 Na raiz do repositório, em PowerShell, subir com `dotnet run --project src/InvoiceRecognizer.Api` e, em outro terminal, chamar `Invoke-RestMethod http://localhost:4318/api/health`. A resposta tem `status: ok` e `node: ok`. Parar a API, subir de novo e repetir a chamada com o mesmo resultado. Confirmar que não existe arquivo em `data/` nem em `models/`.
