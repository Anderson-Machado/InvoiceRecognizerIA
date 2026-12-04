import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractInvoice } from './extract.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const fixture = path.join(repoRoot, 'fixtures', 'sample-invoice.txt');
const pointerPath = path.join(repoRoot, 'models', 'published.txt');
const pointerBefore = fs.readFileSync(pointerPath, 'utf8');
const result = await extractInvoice(fixture);
const pointerAfter = fs.readFileSync(pointerPath, 'utf8');

const expectedFields = {
  accessKey: '35260300000000000100550010001234561000000000',
  issuerTaxId: '12.345.678/0001-90',
  number: '000123456',
  issueDate: '15/03/2026',
  totalAmount: 224.8
};
const expectedItems = [
  { code: 'A12345678', description: 'FILTRO DE AGUA', quantity: 2, amount: 89.9 },
  { code: 'B98765432', description: 'RELE DE PARTIDA', quantity: 1, amount: 45 }
];

const failures = [];
for (const [name, value] of Object.entries(expectedFields)) {
  if (result.fields?.[name] !== value) {
    failures.push(`fields.${name}: esperado ${value}, recebido ${result.fields?.[name]}`);
  }
}

if (result.items?.length !== expectedItems.length) {
  failures.push(`items: esperados ${expectedItems.length}, recebidos ${result.items?.length}`);
}

expectedItems.forEach((expected, index) => {
  const item = result.items?.[index];
  if (!item) {
    return;
  }

  for (const name of ['code', 'description', 'quantity', 'amount']) {
    if (item[name] !== expected[name]) {
      failures.push(`items[${index}].${name}: esperado ${expected[name]}, recebido ${item[name]}`);
    }
  }

  if (typeof item.confidence !== 'number' || Number.isNaN(item.confidence)) {
    failures.push(`items[${index}].confidence não é a confiança da linha`);
  }
});

const address = result.items?.find((item) => String(item.description).includes('Rua das Industrias')
  || String(item.code).includes('Rua'));
if (address) {
  failures.push('a linha de endereço entrou em items');
}

const version = path.posix.basename(pointerBefore.trim().replaceAll('\\', '/'));
if (result.version !== version) {
  failures.push(`version: esperado ${version}, recebido ${result.version}`);
}

if (pointerAfter !== pointerBefore) {
  failures.push('models/published.txt foi alterado');
}

if (typeof result.averageConfidence !== 'number' || typeof result.ocrText !== 'string') {
  failures.push('a resposta não traz averageConfidence e ocrText');
}

if (!result.ocrText?.includes('NF-e 000123456')) {
  failures.push('ocrText não é o texto do fixture');
}

if (failures.length > 0) {
  console.error(JSON.stringify({ failures, result }, null, 2));
  process.exit(1);
}
