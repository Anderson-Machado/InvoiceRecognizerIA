import fs from 'node:fs';
import path from 'node:path';
import * as tf from '@tensorflow/tfjs';

export async function saveVersion(model, repoRoot, folder, result) {
  const directory = absoluteDirectory(repoRoot, folder);
  fs.mkdirSync(directory, { recursive: true });

  await model.save(tf.io.withSaveHandler(async (artifacts) => {
    const modelJson = {
      modelTopology: artifacts.modelTopology,
      format: 'layers-model',
      weightsManifest: [
        {
          paths: ['weights.bin'],
          weights: artifacts.weightSpecs
        }
      ]
    };
    fs.writeFileSync(path.join(directory, 'model.json'), JSON.stringify(modelJson));
    fs.writeFileSync(path.join(directory, 'weights.bin'), Buffer.from(artifacts.weightData));
    return {
      modelArtifactsInfo: {
        dateSaved: new Date(),
        modelTopologyType: 'JSON'
      }
    };
  }));

  fs.writeFileSync(path.join(directory, 'result.json'), JSON.stringify(result));
}

export async function loadVersion(repoRoot, folder) {
  const directory = absoluteDirectory(repoRoot, folder);
  const modelJson = JSON.parse(fs.readFileSync(path.join(directory, 'model.json'), 'utf8'));
  const weights = fs.readFileSync(path.join(directory, 'weights.bin'));
  const weightData = weights.buffer.slice(weights.byteOffset, weights.byteOffset + weights.byteLength);
  return tf.loadLayersModel(tf.io.fromMemory(
    modelJson.modelTopology,
    modelJson.weightsManifest[0].weights,
    weightData
  ));
}

export function readResult(repoRoot, folder) {
  const directory = absoluteDirectory(repoRoot, folder);
  return JSON.parse(fs.readFileSync(path.join(directory, 'result.json'), 'utf8'));
}

function absoluteDirectory(repoRoot, folder) {
  return path.join(repoRoot, ...folder.split('/'));
}
