# model-training Specification

## Purpose

Treina o classificador de linhas da nota, grava os arquivos da versão no disco e publica a primeira versão quando a API sobe.

## Requirements

### Requirement: Training writes a version on disk
O comando de treino da lib MUST gravar uma versão em `models/electrolux-nota/vN/`, com `model.json`, `weights.bin` e `result.json`. `N` MUST ser a quantidade de pastas já existentes em `models/electrolux-nota` mais um. `model.json` MUST conter `modelTopology`, `format` igual a `layers-model` e `weightsManifest` apontando para `weights.bin`. `result.json` MUST conter `name`, `folder` e `accuracy`. `folder` MUST ser o caminho relativo à raiz do repositório. A acurácia impressa MUST ser de pelo menos `0.90`. O treino MUST NOT abrir o SQL Server.

#### Scenario: First training run
- **WHEN** `npm run train` roda em `lib` e `models/electrolux-nota` ainda não tem pasta de versão
- **THEN** existem `models/electrolux-nota/v1/model.json`, `weights.bin` e `result.json`, o `name` é `v1`, o `folder` é `models/electrolux-nota/v1` e a acurácia impressa é de pelo menos `0.90`

#### Scenario: Training does not use the database
- **WHEN** `npm run train` termina
- **THEN** a lib não abriu conexão com o SQL Server

### Requirement: First training sets the published pointer
Se `models/published.txt` não existir, o treino MUST gravar nele a pasta da versão recém-criada. Se o arquivo já existir, o treino MUST NOT alterar esse arquivo.

#### Scenario: Pointer is missing
- **WHEN** `npm run train` cria a primeira versão e `models/published.txt` não existe
- **THEN** `models/published.txt` passa a existir e o conteúdo é `models/electrolux-nota/v1`

#### Scenario: Pointer already exists
- **WHEN** `models/published.txt` já aponta para uma versão e `npm run train` roda de novo
- **THEN** o conteúdo de `models/published.txt` permanece o mesmo e a nova pasta é a versão seguinte

### Requirement: API publishes the pointed version once
Na subida da API, se não houver versão publicada e `models/published.txt` existir, o sistema MUST publicar a versão descrita pelo `result.json` dessa pasta. Se já houver versão publicada, a subida MUST NOT publicar outra. `GET /api/model` MUST mostrar essa versão publicada, com a mesma acurácia do `result.json`. Reiniciar a API MUST manter a mesma versão publicada.

#### Scenario: API starts after the first training
- **WHEN** o primeiro treino gravou `models/published.txt` e a API sobe sem versão publicada no banco
- **THEN** `GET /api/model` responde `200` e `published` traz o `name`, o `folder` e a `accuracy` do `result.json` da pasta apontada

#### Scenario: Second training does not replace the published version
- **WHEN** um segundo `npm run train` cria `v2` e a API é reiniciada
- **THEN** a pasta `models/electrolux-nota/v2` existe e `GET /api/model` continua mostrando a versão publicada anterior

#### Scenario: Restart keeps the published version
- **WHEN** a API é parada e iniciada de novo depois de já ter publicado uma versão
- **THEN** `GET /api/model` devolve a mesma versão publicada
