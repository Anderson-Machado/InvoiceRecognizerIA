# Spec 01 — Esqueleto

Sobe a API .NET e prova a ponte com a lib Node. Ainda não existe modelo, banco nem tela de extração.

## Pré-requisito

A spec 00 foi lida. A pasta do projeto é:

```text
C:\SENSEDIA\ELECTROLUX\InvoiceRecognizerIA
```

```powershell
dotnet --version
node -v
```

O SDK precisa ser .NET 10 estável, linha `10.0.x`. Não use o SDK 11 preview ou RC. O Node precisa ser 22 ou superior e estar no `PATH`, porque o Jering procura o executável `node`.

## Arquivos desta spec

```text
global.json
InvoiceRecognizerIA.sln
src/InvoiceRecognizer.Api/InvoiceRecognizer.Api.csproj
src/InvoiceRecognizer.Api/Program.cs
src/InvoiceRecognizer.Api/Properties/launchSettings.json
lib/package.json
lib/bridge.cjs
.gitignore
```

## API

Crie o projeto com target `net10.0`. Pacote NuGet: `Jering.Javascript.NodeJS` versão `7.0.0`.

`global.json` na raiz fixa o SDK em `10.0.402`, com `rollForward: latestFeature` e `allowPrerelease: false`. Assim um patch estável mais novo da linha 10 entra, e o SDK `11.0.100-rc` instalado nesta máquina fica de fora.

`launchSettings.json` usa só `http://localhost:4318`.

Na subida, configure o Jering com `ProjectPath` apontando para a pasta `lib`, a partir da raiz do repositório. A raiz é dois níveis acima do diretório do `.csproj`.

`GET /api/health` chama a exportação `ping` de `bridge.cjs` e responde `200`:

```json
{ "status": "ok", "node": "ok" }
```

Se o Node não responder, a requisição falha. Não devolva `ok` sem ter chamado a lib.

## Lib

`lib/package.json` tem `"name": "invoice-recognizer-lib"` e `"type": "module"`. Nesta spec ainda não há dependência de TensorFlow nem de OCR.

`lib/bridge.cjs`:

```javascript
module.exports = {
  ping: (callback) => callback(null, 'ok')
}
```

O primeiro parâmetro é o callback do Jering. O valor de sucesso vai no segundo argumento de `callback`.

## .gitignore

Ignore `bin/`, `obj/`, `node_modules/`, `data/`, `uploads/` e `models/`.

## Fora desta spec

Banco, treino, upload, tela e TensorFlow.

## Como verificar

Na raiz do repositório:

```powershell
dotnet run --project src/InvoiceRecognizer.Api
```

Em outro terminal:

```powershell
Invoke-RestMethod http://localhost:4318/api/health
```

## Critérios de aceite

- A resposta é `status: ok` e `node: ok`.
- Parar a API e subir de novo continua chamando o Node.
- Não existe arquivo em `data/` nem em `models/`.
