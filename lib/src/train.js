import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as tf from '@tensorflow/tfjs';
import { lineFeatures } from './features.js';
import { saveVersion } from './modelIo.js';

const classes = ['accessKey', 'taxId', 'number', 'date', 'item', 'total', 'other'];
const samplesPerClass = 100;

export async function train() {
  await tf.ready();
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const name = nextVersionName(repoRoot);
  const folder = `models/invoice-note/${name}`;
  const examples = buildExamples();
  const { trainExamples, testExamples } = splitExamples(examples);

  const model = tf.sequential();
  model.add(tf.layers.dense({ units: 32, activation: 'relu', inputShape: [45] }));
  model.add(tf.layers.dense({ units: 16, activation: 'relu' }));
  model.add(tf.layers.dense({ units: 7, activation: 'softmax' }));
  model.compile({
    optimizer: tf.train.adam(0.01),
    loss: 'categoricalCrossentropy',
    metrics: ['accuracy']
  });

  const trainXs = tf.tensor2d(trainExamples.map((example) => example.features));
  const trainYs = tf.oneHot(tf.tensor1d(trainExamples.map((example) => example.label), 'int32'), classes.length);
  await model.fit(trainXs, trainYs, { epochs: 40, shuffle: true, verbose: 0 });

  const testXs = tf.tensor2d(testExamples.map((example) => example.features));
  const testYs = tf.oneHot(tf.tensor1d(testExamples.map((example) => example.label), 'int32'), classes.length);
  const evaluation = model.evaluate(testXs, testYs);
  const accuracy = Number((await evaluation[1].data())[0]);

  const result = { name, folder, accuracy };
  await saveVersion(model, repoRoot, folder, result);
  writePointerIfMissing(repoRoot, folder);

  trainXs.dispose();
  trainYs.dispose();
  testXs.dispose();
  testYs.dispose();
  evaluation.forEach((tensor) => tensor.dispose());
  model.dispose();

  return result;
}

function nextVersionName(repoRoot) {
  const base = path.join(repoRoot, 'models', 'invoice-note');
  if (!fs.existsSync(base)) {
    return 'v1';
  }

  const count = fs.readdirSync(base, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .length;
  return `v${count + 1}`;
}

function writePointerIfMissing(repoRoot, folder) {
  const pointer = path.join(repoRoot, 'models', 'published.txt');
  if (fs.existsSync(pointer)) {
    return;
  }

  fs.mkdirSync(path.dirname(pointer), { recursive: true });
  fs.writeFileSync(pointer, folder);
}

const canonicalLines = [
  ['accessKey', 'chave 35260300000000000100550010001234561000000000'],
  ['taxId', 'cnpj 12.345.678/0001-90'],
  ['number', 'nf-e 000123456'],
  ['date', 'emissao 15/03/2026'],
  ['item', 'A12345678 FILTRO DE AGUA 2 89,90'],
  ['item', 'B98765432 RELE DE PARTIDA 1 45,00'],
  ['total', 'valor total 224,80'],
  ['other', 'endereco rua das flores 120'],
  ['other', 'observacao documento sem campo']
];

function buildExamples() {
  const examples = canonicalLines.map(([name, line]) => ({
    label: classes.indexOf(name),
    features: lineFeatures(line)
  }));

  for (let index = 0; index < samplesPerClass; index += 1) {
    classes.forEach((name, label) => {
      examples.push({
        label,
        features: lineFeatures(sampleLine(name, index))
      });
    });
  }
  return examples;
}

function sampleLine(name, index) {
  const day = String((index % 28) + 1).padStart(2, '0');
  const month = String((index % 12) + 1).padStart(2, '0');
  const cents = String(index % 100).padStart(2, '0');
  switch (name) {
    case 'accessKey':
      return `chave ${String(35260300000000000100550010001234561000000000n + BigInt(index)).padStart(44, '0')}`;
    case 'taxId':
      return `cnpj ${String(10 + (index % 89)).padStart(2, '0')}.345.678/0001-${String(10 + (index % 89)).padStart(2, '0')}`;
    case 'number':
      return `nf-e ${String(100000000 + index)}`;
    case 'date':
      return `emissao ${day}/${month}/2026`;
    case 'item': {
      const descriptions = ['FILTRO DE AGUA', 'RELE DE PARTIDA', 'CABO DE FORCA'];
      const description = descriptions[index % descriptions.length];
      const prefix = 'ABC'[index % 3];
      return `${prefix}${String(10000000 + index)} ${description} ${1 + (index % 5)} ${10 + (index % 80)},${cents}`;
    }
    case 'total':
      return `valor total ${100 + index},${cents}`;
    default:
      return [
        `rua das flores ${100 + index} centro`,
        `observacao entrega no periodo da tarde ${index}`,
        `agradecemos a preferencia do cliente ${index}`
      ][index % 3];
  }
}

function splitExamples(examples) {
  const shuffled = [...examples];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }

  const testCount = Math.floor(shuffled.length * 0.2);
  return {
    testExamples: shuffled.slice(0, testCount),
    trainExamples: shuffled.slice(testCount)
  };
}

const isDirectRun = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const result = await train();
  console.log(JSON.stringify(result));
}
