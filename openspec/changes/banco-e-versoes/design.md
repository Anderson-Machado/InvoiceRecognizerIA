# Design

## Context

A API já sobe em `net10.0` na porta `4318` e `GET /api/health` chama `ping` em `lib/bridge.cjs`. A raiz do repositório já é calculada em `Program.cs` como dois níveis acima do content root. Ver `proposal.md` para a motivação. O banco travado é o SQL Server Express local, não um arquivo do repositório. `api-health` continua proibindo arquivo em `data/` e em `models/` no caminho do health check.

## Goals / Non-Goals

**Goals:**

- A primeira subida cria o database e as quatro tabelas de forma idempotente.
- `GET /api/model` lê a única versão `published`, ou devolve `published` nulo.
- `PublishVersion` deixa a ficha e o ponteiro `models/published.txt` prontos para a spec de treino chamar, sem ser chamado nesta change.

**Non-Goals:**

- Rota de treino, de nota, de produto ou de correção.
- Entity Framework, SQLite e qualquer arquivo `nota.db`.
- Criar a pasta `models/` na subida ou no `GET /api/model`.

## Decisions

### Driver `Microsoft.Data.SqlClient` 8.0.0, sem Entity Framework

O acesso fica em `InvoiceDb`, com SQL explícito. A versão `8.0.0` é a estável publicada em 26/11/2026, licença MIT, uso comercial gratuito, com TFM `net10.0`. A prévia `8.0.0-preview1.26313.4` não entra. Não há pacote companheiro desta família no projeto.

Alternativa considerada: Entity Framework Core. Foi descartada porque a spec de origem fixa o SQL, o driver e os arquivos, e um modelo de migração não está nessa lista.

### Connection string no `appsettings.json`, primeiro contato em `master`

A chave `ConnectionStrings:InvoiceRecognizer` guarda:

```text
Server=localhost\SQLEXPRESS;Database=InvoiceRecognizer;Trusted_Connection=True;Encrypt=True;TrustServerCertificate=True
```

Não há usuário nem senha. `TrustServerCertificate=True` vale só para este Express local. Para criar o database, `InvoiceDb` abre uma conexão na mesma instância com `Database=master`, executa `CREATE DATABASE` somente quando `sys.databases` não tem `InvoiceRecognizer`, e só então usa a connection string da aplicação.

Alternativa considerada: apontar a connection string direto para `InvoiceRecognizer` e criar o database num script manual. Foi descartada porque a spec exige que a API crie o database na primeira execução.

### Tabelas só quando `OBJECT_ID` é nulo

O SQL Server 2022 não tem `CREATE TABLE IF NOT EXISTS`. Cada `CREATE TABLE` roda apenas se `OBJECT_ID` da tabela for nulo. O `CHECK` de `status` nasce dentro do `CREATE TABLE` de `versions`. O índice filtrado único `UX_versions_one_published` nasce no mesmo passo, em `status` onde `status = N'published'`. Não há chave estrangeira: a spec de origem não declara.

`created_at` é `DATETIMEOFFSET` em UTC. Na resposta, `createdAt` sai como `yyyy-MM-ddTHH:mm:ss.fffZ`. As propriedades C# ficam em PascalCase e o serializador padrão da API emite camelCase.

### Publicar é transação no banco e ponteiro no disco

`PublishVersion(name, folder, accuracy)` abre uma transação, passa a linha `published` atual para `archived`, insere a nova com status `published` e confirma. Depois cria `models/` se precisar e grava o folder, relativo à raiz, como conteúdo único de `models/published.txt`. A raiz é a mesma já usada para achar `lib`. `GetPublishedVersion` devolve a linha `published` ou ausência. `ListVersions` devolve todas, da mais nova para a mais antiga. `ArchivePublished` só muda o status. Não apaga `published.txt` e não cria `models/`.

Nenhuma rota desta change chama `PublishVersion`. `GET /api/model` só lê. Por isso a subida e essa rota não criam arquivo em `models/`.

Alternativa considerada: gravar o ponteiro dentro da transação, antes do commit. Foi descartada porque um rollback deixaria `published.txt` apontando para uma versão que o banco não publicou. O disco fica depois do commit. Se a escrita do arquivo falhar, a exceção sobe e a linha já está publicada: o risco está registrado abaixo.

### A subida falha se o Express não responder

`Program.cs` chama a garantia do schema antes de `app.Run`. Se a instância estiver parada, o processo não fica no ar com `GET /api/model` mentindo que o catálogo existe. A rota `GET /api/health` permanece como está, chamando o Node.

## Risks / Trade-offs

- [Instância `localhost\SQLEXPRESS` parada ou sem permissão do Windows] → a API não sobe. Não há fallback para SQLite.
- [Commit da versão publicado e falha ao gravar `published.txt`] → o banco tem uma linha `published` e o ponteiro não. Esta change não chama `PublishVersion`. A spec de treino precisa tratar essa falha se passar a publicar.
- [`ArchivePublished` deixa `published.txt` antigo] → o método só arquiva a linha, como a spec descreve. Quem publica de novo é `PublishVersion`, que reescreve o arquivo.
- [`TrustServerCertificate=True`] → aceitável só neste Express local, que não tem certificado confiável. Não copiar essa connection string para outro servidor.
- [DDL na subida] → o custo é uma ida ao `master` e quatro consultas de `OBJECT_ID`. As tabelas nascem vazias. Não há migração de dados anteriores.

## Migration Plan

Parar a API se ela estiver no ar. Subir de novo com `dotnet run --project src/InvoiceRecognizer.Api` na raiz. A primeira execução cria o database. Conferir `GET /api/model` e `sys.tables`. Para desfazer, parar a API, remover o pacote e `InvoiceDb`, e dropar o database `InvoiceRecognizer` se ele tiver sido criado por esta change e ainda estiver vazio. Não deve existir `data\nota.db`.
