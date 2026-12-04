import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as tf from '@tensorflow/tfjs';
import { createWorker } from 'tesseract.js';
import { lineFeatures } from './features.js';
import { loadVersion } from './modelIo.js';
import { parseInvoice } from './parseInvoice.js';

const classes = ['accessKey', 'taxId', 'number', 'date', 'item', 'total', 'other'];
const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp']);

export async function extractText(source) {
  const extension = path.extname(source).toLowerCase();
  if (extension === '.txt') {
    return fs.readFileSync(source, 'utf8');
  }

  if (!imageExtensions.has(extension)) {
    throw new Error(`Fonte não suportada: ${extension || source}`);
  }

  const worker = await createWorker('por', 1, {
    cachePath: path.join(repoRoot(), 'data', 'tess')
  });
  try {
    const result = await worker.recognize(source);
    return result.data.text;
  } finally {
    await worker.terminate();
  }
}

export async function extractInvoice(source) {
  const root = repoRoot();
  const pointerPath = path.join(root, 'models', 'published.txt');
  if (!fs.existsSync(pointerPath)) {
    throw new Error('Não há modelo publicado.');
  }

  const folder = fs.readFileSync(pointerPath, 'utf8').trim();
  const ocrText = await extractText(source);
  const lines = ocrText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  await tf.ready();
  const model = await loadVersion(root, folder);
  const classifiedLines = [];
  try {
    for (const text of lines) {
      classifiedLines.push(await classifyLine(model, text));
    }
  } finally {
    model.dispose();
  }

  const parsed = parseInvoice(classifiedLines);
  const averageConfidence = classifiedLines.length === 0
    ? 0
    : classifiedLines.reduce((sum, line) => sum + line.confidence, 0) / classifiedLines.length;

  return {
    ...parsed,
    version: path.posix.basename(folder.replaceAll('\\', '/')),
    averageConfidence,
    ocrText
  };
}

async function classifyLine(model, text) {
  const input = tf.tensor2d([lineFeatures(text)]);
  const output = model.predict(input);
  const probabilities = Array.isArray(output) ? output[0] : output;
  try {
    const scores = await probabilities.data();
    let best = 0;
    for (let index = 1; index < scores.length; index += 1) {
      if (scores[index] > scores[best]) {
        best = index;
      }
    }

    return {
      text,
      label: classes[best],
      confidence: scores[best]
    };
  } finally {
    input.dispose();
    if (Array.isArray(output)) {
      output.forEach((tensor) => tensor.dispose());
    } else {
      output.dispose();
    }
  }
}

function repoRoot() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
}
