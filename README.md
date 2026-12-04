# InvoiceRecognizerIA

Prova de conceito para extrair itens de nota fiscal da Electrolux e cadastrar produto. A tela chama um backend .NET. O .NET aciona uma lib Node, e essa lib usa TensorFlow.js.

Pasta de trabalho na sua máquina:

```text
C:\SENSEDIA\ELECTROLUX\InvoiceRecognizerIA
```

Copie este repositório para essa pasta e implemente uma spec por vez, na ordem. Cada spec termina com a API ainda subindo na sua máquina. Não antecipe o código da spec seguinte.

## Ordem

| Spec | O que fica pronto |
| --- | --- |
| [00 — Visão](specs/00-visao.md) | Decisões travadas. Não gera código. |
| [01 — Esqueleto](specs/01-esqueleto.md) | A API .NET sobe e o Jering chama a lib Node. |
| [02 — Banco e versões](specs/02-banco-e-versoes.md) | O .NET guarda a ficha do modelo no SQLite. |
| [03 — Treino](specs/03-treino-e-arquivos-do-modelo.md) | `npm run train` na lib grava `model.json` + pesos. |
| [04 — Extração](specs/04-extracao-da-nota.md) | A lib lê a nota e devolve o JSON. |
| [05 — API](specs/05-api-para-clientes.md) | `POST /api/invoices` no .NET, usando a lib. |
| [06 — Tela](specs/06-tela-de-cadastro.md) | Upload, preview da imagem e cadastro do produto. |
| [07 — Correções](specs/07-correcoes-e-nova-versao.md) | O .NET publica versão nova só se o teste não piorar. |

## Como usar

1. Leia a spec inteira antes de escrever código.
2. Implemente só os arquivos listados nela.
3. Rode a verificação no final da spec, no PowerShell, dentro de `C:\SENSEDIA\ELECTROLUX\InvoiceRecognizerIA`.
4. Só então abra a próxima.

Requisitos de máquina: SDK .NET 10 estável (linha `10.0.x`, não o SDK 11 preview ou RC), Node.js 22 ou superior, Windows com PowerShell.
