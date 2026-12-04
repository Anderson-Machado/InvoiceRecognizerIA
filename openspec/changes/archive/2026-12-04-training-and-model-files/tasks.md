# Tasks

## 1. Dependência

- [x] 1.1 Em `lib/package.json`, adicionar `@tensorflow/tfjs` versão `4.22.0` e o script `train` com `node src/train.js`. Verificar que o arquivo não cita `@tensorflow/tfjs-node` nem versão `rc`.

## 2. Treino

- [x] 2.1 Criar `lib/src/features.js` com o vetor de 46 posições descrito no design: normalização em minúsculas e sem acento, seis sinais numéricos, oito flags de palavra e 32 trigramas. Verificar que o arquivo exporta essa função e não abre banco.
- [x] 2.2 Criar `lib/src/modelIo.js` para gravar e ler `model.json`, `weights.bin` e `result.json` no formato layers, com caminhos a partir da raiz do repositório. Verificar que `model.json` previsto contém `format` igual a `layers-model` e `weightsManifest` apontando para `weights.bin`.
- [x] 2.3 Criar `lib/src/train.js` exportando `train`, gerando pelo menos 80 linhas por classe, separando 20% para teste fora do `fit`, e usando a rede `32 relu`, `16 relu`, `7 softmax`, `adam` `0.01`, 40 épocas. O nome é `vN` pela contagem de pastas em `models/electrolux-nota`. Gravar `models/published.txt` só quando ele não existir. O script imprime `{ name, folder, accuracy }`. Verificar que o arquivo não referencia SQL Server.

## 3. Registro na subida

- [x] 3.1 Em `src/InvoiceRecognizer.Api/Program.cs`, depois do schema, se `GetPublishedVersion()` for nula e `models/published.txt` existir, ler o `result.json` da pasta apontada e chamar `PublishVersion`. Se já houver versão publicada, não publicar outra. Verificar que `GET /api/model` não dispara treino e que `GET /api/health` continua chamando o ping.

## 4. Verificação

- [x] 4.1 Na raiz do repositório, em PowerShell: `cd lib`, `npm install`, `npm run train`, `cd ..`, `dotnet run --project src/InvoiceRecognizer.Api`. Em outro terminal, `Invoke-RestMethod http://localhost:4318/api/model` mostra a primeira versão publicada com a mesma acurácia do `result.json`, de pelo menos `0.90`. Rodar `npm run train` de novo, reiniciar a API e consultar `GET /api/model` outra vez: existe `v2` e a publicada não mudou.
