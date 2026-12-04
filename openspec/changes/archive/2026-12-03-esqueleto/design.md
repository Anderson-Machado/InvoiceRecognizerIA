# Design

## Context

O repositório ainda não tem solution, projeto .NET nem lib. Ver `proposal.md` para a motivação. A visão trava ASP.NET Core `net10.0` na porta `4318`, a ponte `Jering.Javascript.NodeJS` `7.0.0` e o formato de callback em `lib/bridge.cjs`. A raiz de `models`, `data` e `uploads` é a pasta do repositório, dois níveis acima do `.csproj`.

## Goals / Non-Goals

**Goals:**

- Um processo .NET sobe e responde só depois de o Node ter devolvido o ping.
- O caminho da lib é estável quando o comando roda na raiz do repositório: `dotnet run --project src/InvoiceRecognizer.Api`.
- A lib fica pronta para, numa change futura, carregar módulos ESM de `lib/src` via `import()` a partir do `bridge.cjs`.

**Non-Goals:**

- Abrir o SQL Server, OCR ou TensorFlow.js nesta change. O banco já está decidido para a spec 02: SQL Server Express local, não SQLite.
- Tratar falha do Node como sucesso degradado.

## Decisions

### Ponte pelo Jering, não por processo solto

O .NET registra o Jering e aponta `ProjectPath` para `<raiz>/lib`. A rota chama a exportação `ping` de `bridge.cjs`. O módulo usa o contrato do Jering: o primeiro argumento é o callback e o sucesso sai em `callback(null, 'ok')`.

Alternativa considerada: `Process.Start("node")` com stdout. Foi descartada porque a visão já travou o Jering e as changes seguintes reutilizam a mesma ponte para `extractInvoice` e `train`.

### Raiz resolvida a partir do content root

No `dotnet run --project`, o content root do ASP.NET Core é o diretório do `.csproj`. A raiz do repositório é `ContentRootPath` mais `../..`. `ProjectPath` é essa raiz mais `lib`. Não usar o diretório de trabalho do shell: ele muda conforme o terminal.

Alternativa considerada: caminho absoluto fixo da máquina. Foi descartada porque quebra se a pasta do repositório mudar de lugar.

### `bridge.cjs` em CommonJS, `package.json` com `"type": "module"`

A extensão `.cjs` mantém `module.exports` mesmo com `"type": "module"`. Os arquivos futuros de `lib/src` serão ESM e o bridge fará `import()`. Nesta change o bridge só exporta `ping`. O `package.json` não declara dependência npm.

Alternativa considerada: bridge em `.js` ou `.mjs`. `.js` viraria ESM por causa do `type` e o Jering deixaria de ver `module.exports`. `.mjs` não é o arquivo nomeado na spec de origem.

### Porta só em HTTP

`launchSettings.json` define apenas `http://localhost:4318`. Sem perfil HTTPS. A API local fica sem autenticação, como a visão trava para o POC inteiro.

### Target `net10.0` com SDK estável

O projeto nasce em `net10.0`. Não há código anterior para migrar. A última versão estável publicada é o runtime `10.0.15` com SDK `10.0.404` (10 de novembro de 2026, LTS até 14 de novembro de 2028). Nesta máquina o SDK estável instalado é `10.0.402` e o runtime é `10.0.13`. O `dotnet` sem pin escolhe `11.0.100-rc.2.26504.105`, que é release candidate e fica fora do build.

`global.json` na raiz:

```json
{
  "sdk": {
    "version": "10.0.402",
    "rollForward": "latestFeature",
    "allowPrerelease": false
  }
}
```

`latestFeature` aceita um patch estável mais novo da linha 10, por exemplo `10.0.404`, quando ele estiver instalado. `allowPrerelease: false` impede o SDK 11 RC.

Alternativa considerada: target `net11.0`. Foi descartada porque o pedido é .NET 10, o .NET 10 é o LTS, e o único SDK 11 nesta máquina ainda é RC.

O Jering `7.0.0` permanece. O NuGet marca `net10.0` como compatível pelo asset `net7.0` e pelas dependências `>= 7.0.0`. Não existe versão estável mais nova desse pacote. O pacote não foi republicado desde setembro de 2023, então a prova continua sendo o `GET /api/health`.

## Risks / Trade-offs

- [SDK 11 RC selecionado por ser o mais novo] → `global.json` com `allowPrerelease: false` força a linha 10 estável. Sem esse arquivo, `dotnet --version` nesta máquina responde `11.0.100-rc.2`.
- [Jering 7.0.0 sem TFM `net10.0` explícito] → o restore usa o asset `net7.0`. Se a chamada quebrar em runtime, o health check falha e a change não passa. Não trocar o pacote por uma prévia.
- [Node ausente do `PATH`] → o Jering não acha o executável e `GET /api/health` falha. Não capturar essa falha para devolver `ok`.
- [Content root diferente do diretório do `.csproj`] → `ProjectPath` aponta para a pasta errada. O aceite desta change é `dotnet run --project` a partir da raiz, caso em que o content root é o diretório do projeto.
- [Processo Node reaproveitado dentro do mesmo processo .NET] → um único ping não prova reinício. O aceite inclui parar a API e subir de novo.
- [`"type": "module"` sem código ESM ainda] → não muda o `bridge.cjs`, e deixa o formato certo para a próxima change que criar `lib/src`.

## Migration Plan

Não há sistema anterior. Subir com `dotnet run --project src/InvoiceRecognizer.Api` na raiz e consultar `GET /api/health`. Para desfazer, parar o processo e remover os arquivos listados no proposal. Nada em `data/` ou `models/` deve ser criado.
