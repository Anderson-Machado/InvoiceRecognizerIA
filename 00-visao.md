# Spec 00 — Visão

Esta spec trava o desenho. Ela não cria arquivo de código.

## Objetivo

A tela envia a foto da nota para um backend .NET. O .NET pede a extração para uma lib Node. A lib lê a nota com OCR e classifica as linhas com TensorFlow.js. O JSON volta para o .NET cadastrar o produto.

## Caminho

```text
C:\SENSEDIA\ELECTROLUX\InvoiceRecognizerIA
```

## Fluxo

```text
Angular ou HTML
    → POST /api/invoices no backend .NET
    → Jering.Javascript.NodeJS chama extractInvoice na lib
    → a lib importa @tensorflow/tfjs a partir do node_modules dela
    → OCR lê a imagem
    → o modelo classifica cada linha
    → o parser monta chave, CNPJ, número, data, total e itens
    → o JSON volta para o .NET
    → a confirmação grava o produto
```

O Jering é o pacote NuGet que sobe um Node dentro do processo .NET. Ele não importa o TensorFlow.js. Quem importa é a lib, no `bridge.cjs` e nos módulos em `lib/src`.

## Onde cada coisa mora

| Dado | Lugar |
| --- | --- |
| API HTTP, banco, upload, cadastro | Projeto `src/InvoiceRecognizer.Api` |
| OCR, TensorFlow.js, treino, parser | Pasta `lib` |
| Pesos e `model.json` | Arquivo em `models/electrolux-nota/vN/` |
| Ponteiro da versão em uso | `models/published.txt` |
| Ficha da versão, notas, produtos, correções | SQL Server Express local, banco `InvoiceRecognizer`, aberto só pelo .NET |
| Foto da nota | Arquivo em `uploads/` |

O `save` do TensorFlow.js grava os pesos. O banco só aponta para a pasta da versão.

A raiz de `models`, `data` e `uploads` é a pasta do repositório, não a pasta do `.csproj`. `data/` fica para o cache do OCR. O banco não é arquivo do repositório.

## Decisões travadas

- API: ASP.NET Core, target `net10.0`, porta `4318`. O build usa o SDK estável da linha 10. `global.json` impede o SDK 11 preview ou RC.
- Ponte: NuGet `Jering.Javascript.NodeJS` versão estável `7.0.0`.
- A função exposta ao .NET fica em `lib/bridge.cjs`, no formato que o Jering chama: o primeiro argumento é o callback, o resultado sai em `callback(null, valor)`.
- Lib: Node.js 22+, ESM nos arquivos de `lib/src`. O `bridge.cjs` faz `import()` desses arquivos.
- Banco: SQL Server 2022 Express já instalado, instância `localhost\SQLEXPRESS`, banco `InvoiceRecognizer`. Acesso pelo `Microsoft.Data.SqlClient` `8.0.0`, autenticação do Windows, sem senha no repositório. A lib não abre o banco.
- TensorFlow.js puro (`@tensorflow/tfjs`), para não depender de compilação nativa no Windows.
- OCR: `tesseract.js`, idioma `por`.
- O modelo da prova de conceito classifica linhas já lidas. Ele não lê pixel.
- O treino roda na lib. Publicar uma versão nova é decisão do .NET. Uma nota enviada não reensina o modelo.
- Idioma do código: rotas, propriedades JSON, tabelas, colunas, funções, classes e arquivos de código em inglês. O texto que a pessoa lê na tela fica em português, inclusive o valor de `error`. As palavras que o modelo procura na nota (`cnpj`, `nfe`, `emissao`, `filtro`, `qtd`) permanecem as do documento.

## Fora do POC

- Detector de blocos por pixel.
- Treino dentro do `POST /api/invoices`.
- Guardar `weights.bin` dentro do SQL Server.
- A tela importar TensorFlow.js.
- Autenticação de cliente. A API local fica aberta de propósito.

## Critério de aceite

Nenhum. A spec 01 é a primeira que produz código.
