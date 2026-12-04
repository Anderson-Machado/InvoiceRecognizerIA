# Spec Delta

## Purpose

Lê o texto de uma nota, classifica cada linha com a versão publicada e devolve chave, CNPJ, número, data, total e itens.

## ADDED Requirements

### Requirement: Text fixture returns the invoice
`npm run verify`, com o diretório de trabalho em `lib`, MUST ler `fixtures/sample-invoice.txt` na raiz do repositório e MUST encerrar com código 0 somente quando a extração dessa fonte devolver os campos e os dois itens abaixo. A lib MUST NOT abrir o SQL Server e MUST NOT gravar nota nem produto.

O fixture MUST conter estas linhas, com a chave fictícia de 44 dígitos:

```text
CNPJ 12.345.678/0001-90
NF-e 000123456
Emissao 15/03/2026
CHAVE 35260300000000000100550010001234561000000000
A12345678 FILTRO DE AGUA 2 89,90
B98765432 RELE DE PARTIDA 1 45,00
VALOR TOTAL 224,80
Rua das Industrias 100
```

Os campos MUST ser `accessKey` `35260300000000000100550010001234561000000000`, `issuerTaxId` `12.345.678/0001-90`, `number` `000123456`, `issueDate` `15/03/2026` e `totalAmount` `224.8`. Os itens MUST ser `{ code: A12345678, description: FILTRO DE AGUA, quantity: 2, amount: 89.9 }` e `{ code: B98765432, description: RELE DE PARTIDA, quantity: 1, amount: 45 }`. `amount` MUST ser número. A resposta MUST incluir `version`, `averageConfidence` e `ocrText`. `ocrText` MUST ser o texto lido da fonte.

#### Scenario: Verify the sample invoice
- **WHEN** `npm run verify` roda em `lib` e `models/published.txt` aponta para uma versão publicada
- **THEN** o processo encerra com código 0, os campos e os dois itens batem com os valores acima e a lib não abriu o SQL Server

### Requirement: Published folder selects the model
A extração MUST ler `models/published.txt` e MUST classificar as linhas com o modelo dessa pasta. `version` MUST ser o nome da pasta, por exemplo `v1` quando o arquivo contém `models/invoice-note/v1`. Se `models/published.txt` não existir, a extração MUST falhar com uma mensagem dizendo que não há modelo publicado. A nota lida MUST NOT alterar `models/published.txt` nem reensinar o modelo.

#### Scenario: Version comes from the pointer
- **WHEN** `models/published.txt` contém `models/invoice-note/v1` e a extração lê o fixture
- **THEN** `version` é `v1` e o conteúdo de `models/published.txt` permanece o mesmo

#### Scenario: Pointer is missing
- **WHEN** a extração é chamada e `models/published.txt` não existe
- **THEN** a chamada falha e a mensagem diz que não há modelo publicado

### Requirement: Only item lines become items
Uma linha classificada como `other` MUST NOT entrar em `items`. Campo ausente MUST ser `null`. Quando nenhuma linha for item, `items` MUST ser `[]`. A confiança de cada item MUST ser a confiança da linha classificada. `averageConfidence` MUST ser a média das confianças das linhas classificadas.

#### Scenario: Address stays out of the items
- **WHEN** a extração lê o fixture e a linha `Rua das Industrias 100` é classificada como `other`
- **THEN** `items` contém só os dois itens do fixture e não contém essa linha

#### Scenario: Missing field and empty items
- **WHEN** o texto classificado não traz um campo ou não traz nenhuma linha `item`
- **THEN** o campo ausente é `null` e, sem linha `item`, `items` é `[]`

### Requirement: Source is text or image
Uma fonte que termina em `.txt` MUST ser lida como arquivo de texto. Uma fonte `.png`, `.jpg`, `.jpeg` ou `.webp` MUST ser lida por OCR no idioma `por`, com cache em `data/tess` na raiz do repositório. O aceite desta change MUST usar o fixture de texto. A ponte Node MUST continuar exportando `ping` e MUST passar a exportar `extractInvoice`, entregando o objeto da extração no callback de sucesso.

#### Scenario: Text file is read without OCR
- **WHEN** a fonte termina em `.txt`
- **THEN** o texto vem do arquivo e o script de verificação do fixture encerra com código 0

#### Scenario: Bridge returns the extraction
- **WHEN** a ponte recebe `extractInvoice` para o fixture e existe modelo publicado
- **THEN** o callback de sucesso recebe o objeto com `fields`, `items`, `version`, `averageConfidence` e `ocrText`, e `ping` continua devolvendo sucesso
