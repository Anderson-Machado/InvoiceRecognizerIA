# Spec Delta

## Purpose

Recebe a foto da nota pela API, grava o arquivo, registra a extração da lib e devolve o JSON ao cliente.

## ADDED Requirements

### Requirement: Upload directory exists after startup
Na subida, o sistema MUST criar o diretório `uploads/` na raiz do repositório quando ele ainda não existir. A raiz é a pasta do repositório, não a pasta do projeto da API. Uma subida seguinte MUST reutilizar o diretório já criado.

#### Scenario: Directory was missing
- **WHEN** a API sobe e `uploads/` ainda não existe na raiz do repositório
- **THEN** `uploads/` passa a existir nessa raiz

#### Scenario: Directory already exists
- **WHEN** a API sobe e `uploads/` já existe
- **THEN** a subida conclui e o diretório continua no mesmo lugar

### Requirement: Invalid upload is refused
`POST /api/invoices` em `http://localhost:4318` MUST receber `multipart/form-data` no campo `file`. Com versão publicada, o sistema MUST responder `400` e `{ "error": "envie uma imagem png, jpg ou webp" }` quando o campo `file` estiver ausente, quando o arquivo tiver 0 bytes, quando o tipo não for `image/png`, `image/jpeg` nem `image/webp`, ou quando o arquivo tiver mais de 8388608 bytes. Oito megabytes MUST ser 8 × 1024 × 1024 bytes. Um arquivo com exatamente 8388608 bytes MUST NOT ser recusado por tamanho. A comparação do tipo MUST ignorar maiúsculas e parâmetros. Essa recusa MUST NOT gravar arquivo novo em `uploads/` e MUST NOT inserir linha em `invoices`.

#### Scenario: POST without a file
- **WHEN** existe versão publicada e um cliente chama `POST http://localhost:4318/api/invoices` sem o campo `file`
- **THEN** a resposta é `400`, o corpo é `{ "error": "envie uma imagem png, jpg ou webp" }` e `invoices` não ganha linha

#### Scenario: Unsupported media type
- **WHEN** existe versão publicada e o campo `file` chega com tipo diferente de `image/png`, `image/jpeg` e `image/webp`
- **THEN** a resposta é `400` com `{ "error": "envie uma imagem png, jpg ou webp" }` e `uploads/` não ganha arquivo dessa requisição

#### Scenario: File is larger than 8 mebibytes
- **WHEN** existe versão publicada e o campo `file` é `image/png` com 8388609 bytes
- **THEN** a resposta é `400` com `{ "error": "envie uma imagem png, jpg ou webp" }` e `uploads/` não ganha arquivo dessa requisição

### Requirement: Missing published version is refused
Se não houver versão publicada, `POST /api/invoices` MUST responder `409` e `{ "error": "nenhum modelo publicado" }` antes de gravar a imagem. Essa recusa MUST valer mesmo que o arquivo esteja ausente ou seja inválido. A requisição MUST NOT gravar arquivo em `uploads/` e MUST NOT inserir linha em `invoices`.

#### Scenario: Valid image and no published version
- **WHEN** não há versão publicada e o cliente envia uma imagem `image/png`, `image/jpeg` ou `image/webp` de até 8388608 bytes
- **THEN** a resposta é `409`, o corpo é `{ "error": "nenhum modelo publicado" }` e `uploads/` não ganha arquivo dessa requisição

#### Scenario: Empty POST and no published version
- **WHEN** não há versão publicada e o cliente chama `POST /api/invoices` sem arquivo
- **THEN** a resposta é `409` com `{ "error": "nenhum modelo publicado" }` e `invoices` não ganha linha

### Requirement: Accepted image is stored and returned
Com versão publicada e extração bem-sucedida, `POST /api/invoices` MUST gravar a imagem em `uploads/`, chamar `extractInvoice` na ponte Node com o caminho absoluto do arquivo salvo e inserir uma linha em `invoices`. O nome do arquivo MUST ser escolhido pelo servidor, MUST NOT ser o nome enviado pelo cliente e MUST conservar a extensão original. Se o nome original não tiver extensão, a extensão MUST ser `.png`, `.jpg` ou `.webp`, conforme o tipo `image/png`, `image/jpeg` ou `image/webp`. O caminho gravado MUST ser relativo à raiz do repositório, com separador `/`, e MUST apontar para esse arquivo. A linha MUST guardar esse caminho, o id da versão publicada, o texto do OCR e o JSON da extração. A resposta MUST ser `201`. O corpo MUST trazer `invoiceId` igual ao id gravado e MUST trazer `version`, `averageConfidence`, `fields`, `items` e `ocrText` com os valores devolvidos pela extração. `version` MUST ser o nome da versão publicada, por exemplo `v1`. Quem responde a rota MUST ser a API .NET. A lib MUST NOT abrir porta HTTP e MUST NOT abrir o SQL Server.

#### Scenario: PNG, JPEG, or WEBP returns an invoice id
- **WHEN** existe versão publicada e o cliente envia no campo `file` uma imagem `image/png`, `image/jpeg` ou `image/webp` de até 8388608 bytes cuja extração termina com sucesso
- **THEN** a resposta é `201`, o corpo tem `invoiceId`, `version`, `averageConfidence`, `fields`, `items` e `ocrText`, e `invoiceId` é o id da linha gravada

#### Scenario: Saved name is not the client file name
- **WHEN** o cliente envia um arquivo chamado `nota.png` com tipo `image/png` e a extração termina com sucesso
- **THEN** o arquivo fica em `uploads/` com outro nome, a extensão continua `.png` e o caminho relativo gravado não é `uploads/nota.png`

#### Scenario: Stored row keeps path, version, text, and JSON
- **WHEN** a resposta `201` devolve um `invoiceId`
- **THEN** a linha desse id guarda o caminho relativo do arquivo, o id da versão publicada, o mesmo `ocrText` da resposta e o JSON da extração com `version`, `averageConfidence`, `fields`, `items` e `ocrText`

### Requirement: Read back returns the same body
`GET /api/invoices/{id}` MUST responder `200` com o JSON guardado mais `invoiceId` e `version`. Os valores MUST ser os mesmos da resposta `201` que criou essa nota. Se o id não existir, a resposta MUST ser `404`.

#### Scenario: GET matches the POST body
- **WHEN** um `POST /api/invoices` respondeu `201` com um `invoiceId`
- **THEN** `GET /api/invoices/{invoiceId}` responde `200` e o corpo tem os mesmos `invoiceId`, `version`, `averageConfidence`, `fields`, `items` e `ocrText`

#### Scenario: Id does not exist
- **WHEN** um cliente chama `GET /api/invoices/{id}` com um id que não está em `invoices`
- **THEN** a resposta é `404`

### Requirement: Repeated uploads keep the same published version
Duas chamadas seguidas com extração bem-sucedida MUST usar a mesma versão publicada. `version` nas duas respostas MUST ser igual, e as duas linhas MUST guardar o mesmo id de versão. Receber a nota MUST NOT alterar `models/published.txt`, MUST NOT reensinar o modelo e MUST NOT gravar linha em `products` nem em `corrections`. O aceite da rota MUST ser o contrato do `201` e do `GET`. Texto de OCR incompleto MUST NOT impedir esse contrato.

#### Scenario: Two posts share the published version
- **WHEN** dois `POST /api/invoices` seguidos terminam com `201` e ninguém publica outra versão entre eles
- **THEN** as duas respostas trazem o mesmo `version`, as duas linhas guardam o mesmo id de versão e o conteúdo de `models/published.txt` permanece o mesmo

#### Scenario: Upload does not train or register a product
- **WHEN** um `POST /api/invoices` responde `201`
- **THEN** `products` e `corrections` não ganham linha dessa requisição e o modelo publicado não é reensinado

#### Scenario: Incomplete OCR still meets the route contract
- **WHEN** a foto real é aceita, a extração termina e o texto lido fica incompleto
- **THEN** a resposta ainda é `201` com `invoiceId` e o `GET` seguinte devolve o mesmo corpo

### Requirement: Extraction failure stores no invoice
Se a imagem já foi gravada e `extractInvoice` falha, o sistema MUST NOT responder `201` e MUST NOT inserir linha em `invoices`. O sistema não é obrigado a apagar o arquivo já gravado em `uploads/`.

#### Scenario: Bridge returns a failure
- **WHEN** a versão publicada existe, a imagem passou da validação, o arquivo foi gravado e a extração falha
- **THEN** a resposta não é `201` e `invoices` não ganha linha para esse arquivo

### Requirement: Health and model routes stay available
Depois destas rotas existirem, `GET /api/health` MUST continuar respondendo `200` com `status` igual a `ok` e `node` igual a `ok` somente depois do ping da ponte Node. `GET /api/model` MUST continuar respondendo a versão publicada que já respondia antes do envio da nota.

#### Scenario: Health and model after an invoice
- **WHEN** um `POST /api/invoices` respondeu `201` e o Node está disponível
- **THEN** `GET /api/health` responde `200` com `{ "status": "ok", "node": "ok" }` e `GET /api/model` continua mostrando a mesma versão publicada
