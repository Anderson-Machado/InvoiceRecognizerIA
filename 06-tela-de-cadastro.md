# Spec 06 — Tela de cadastro

A pessoa envia a nota pelo navegador, vê a imagem e os campos, e confirma os itens como produto. A página fala só com a API .NET.

## Pré-requisito

`POST /api/invoices` da spec 05 responde.

## Arquivos desta spec

```text
src/InvoiceRecognizer.Api/wwwroot/index.html
src/InvoiceRecognizer.Api/wwwroot/app.js
src/InvoiceRecognizer.Api/wwwroot/styles.css
src/InvoiceRecognizer.Api/Program.cs
src/InvoiceRecognizer.Api/InvoiceDb.cs
```

A API serve `wwwroot` na raiz `/`, com arquivo padrão `index.html`.

## Tela

Uma página só, em português.

- Título: `Cadastro por nota`.
- Texto de apoio: `Envie a foto da nota. O modelo publicado no servidor devolve os itens para o cadastro.`
- Área para escolher a imagem. Ao escolher, a imagem aparece na página antes da resposta do servidor.
- Enquanto a extração roda, a página mostra `Lendo a nota...`.
- Se a API falhar, mostra a mensagem de `error` e a imagem continua visível.
- Com sucesso, mostra a versão usada, a confiança média, chave, CNPJ, número, data, total e uma tabela com código, descrição, quantidade e valor.
- Botão `Cadastrar produtos`, habilitado só quando existe pelo menos um item.
- Abaixo, a lista dos produtos já gravados, recarregada depois do cadastro.
- No topo, a versão publicada vinda de `GET /api/model`. Se `published` for `null`, o envio fica desabilitado e a página diz `Nenhum modelo publicado. Rode npm run train na pasta lib.`

A página não referencia TensorFlow.js nem a pasta `lib`.

## API de produto

`POST /api/invoices/{id}/products`

Sem corpo. Lê os `items` já gravados na nota e insere uma linha em `products` para cada item. Resposta `201` com `{ "saved": N }`.

Nota inexistente: `404`. Nota sem itens: `400` com `{ "error": "a nota nao tem itens para cadastrar" }`.

`GET /api/products` devolve a lista, da mais nova para a mais antiga:

```json
{
  "products": [
    {
      "id": 1,
      "invoiceId": 1,
      "code": "A12345678",
      "description": "FILTRO DE AGUA",
      "quantity": 2,
      "amount": 89.9
    }
  ]
}
```

## Fora desta spec

Retreino, edição de campo na tela, login e projeto Angular. Um Angular futuro chama estes mesmos endereços.

## Como verificar

```powershell
dotnet run --project src/InvoiceRecognizer.Api
```

Abra `http://localhost:4318` no navegador.

1. Com o modelo publicado, a versão aparece no topo.
2. Envie uma imagem. A foto aparece na hora, e o resultado chega em seguida.
3. Se a extração trouxer itens, `Cadastrar produtos` grava e a lista de baixo atualiza.
4. Reduza a janela à largura de um celular: a foto fica acima dos campos, sem corte horizontal.

## Critérios de aceite

- A imagem escolhida é exibida mesmo se a extração falhar.
- O cadastro usa o `invoiceId` devolvido pela API, não um JSON montado só no navegador.
- Recarregar a página mostra os produtos que já estavam no banco.
- Não há segunda página nem framework de front.
