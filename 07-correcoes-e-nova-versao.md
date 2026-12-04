# Spec 07 — Correções e nova versão

Uma correção humana fica guardada no .NET. O retreino roda na lib. O .NET só troca a versão publicada se o teste ficar igual ou melhor.

## Pré-requisito

A tela da spec 06 cadastra produto.

## Arquivos desta spec

```text
lib/src/train.js
lib/bridge.cjs
src/InvoiceRecognizer.Api/Program.cs
src/InvoiceRecognizer.Api/InvoiceDb.cs
src/InvoiceRecognizer.Api/wwwroot/index.html
src/InvoiceRecognizer.Api/wwwroot/app.js
```

## Correção

Na tela, cada campo e cada item podem ser editados antes de cadastrar. O botão `Cadastrar produtos` envia primeiro a correção e só então grava os produtos.

`POST /api/invoices/{id}/corrections`

Corpo: o mesmo JSON de `fields` e `items`, já editado. Grave a linha em `corrections`. Atualize a coluna `json` da nota para esse conteúdo, para o cadastro usar o valor corrigido.

Nota inexistente: `404`.

## Retreino

`POST /api/training` faz o seguinte:

1. Lê as correções gravadas e monta linhas de texto: cada item vira `code description quantity amount`; chave, CNPJ, número, data e total viram uma linha cada.
2. Chama a exportação `train` do `bridge.cjs`, passando essas linhas.
3. A lib junta essas linhas ao conjunto da spec 03, treina, grava a próxima pasta `vN` e devolve `{ name, folder, accuracy }`. A lib não altera `published.txt` nem o SQL Server.
4. O .NET compara `accuracy` com a da versão publicada.
5. Se a nova for menor, grava a versão com status `archived` e mantém a publicada e o `published.txt`. A resposta traz `published: false`.
6. Se for igual ou maior, chama `PublishVersion`, que também atualiza `models/published.txt`.

Resposta:

```json
{
  "published": true,
  "name": "v3",
  "accuracy": 0.96,
  "previousAccuracy": 0.95
}
```

Enquanto o treino roda, um segundo `POST /api/training` responde `409` com `{ "error": "treino em andamento" }`. O controle desse estado fica no .NET.

`npm run train` continua disponível para gerar arquivos locais. Ele não substitui uma versão já publicada.

## Tela

Um botão `Treinar e publicar`, separado do cadastro, chama `POST /api/training` e atualiza a versão exibida no topo. Se `published` for `false`, a página diz que a versão nova ficou arquivada porque a acurácia caiu.

## Fora desta spec

Fila, agendamento e treino automático a cada nota.

## Como verificar

1. Extraia uma nota, altere a descrição de um item e cadastre.
2. Confira uma linha nova em `corrections`.
3. Chame `POST /api/training`.
4. Veja em `GET /api/model` se a publicada mudou só quando a acurácia não caiu.
5. Confira no banco que a versão perdedora ficou `archived` e que os arquivos dela continuam em `models/`.

```powershell
Invoke-RestMethod http://localhost:4318/api/training -Method POST
Invoke-RestMethod http://localhost:4318/api/model
```

## Critérios de aceite

- Fechar o navegador no meio do treino não apaga a versão que já estava publicada.
- Uma correção não muda os pesos até o `POST /api/training` terminar.
- Existe no máximo uma versão `published`.
- O produto cadastrado depois da edição usa a descrição corrigida.
- Quem decide publicar é o .NET. A lib só devolve `name`, `folder` e `accuracy`.
