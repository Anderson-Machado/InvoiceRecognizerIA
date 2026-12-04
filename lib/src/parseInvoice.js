const cnpjPattern = /\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/;
const datePattern = /\d{2}\/\d{2}\/\d{4}/;

function amountPattern() {
  return /\d{1,3}(?:\.\d{3})*,\d{2}/g;
}

export function parseInvoice(classifiedLines) {
  const items = classifiedLines
    .filter((line) => line.label === 'item')
    .map(parseItem)
    .filter((item) => item !== null);

  return {
    fields: {
      accessKey: readField(classifiedLines, 'accessKey', readAccessKey),
      issuerTaxId: readField(classifiedLines, 'taxId', readTaxId),
      number: readField(classifiedLines, 'number', readNumber),
      issueDate: readField(classifiedLines, 'date', readDate),
      totalAmount: readField(classifiedLines, 'total', readTotal)
    },
    items
  };
}

function readField(lines, label, read) {
  const line = lines.find((entry) => entry.label === label);
  if (!line) {
    return null;
  }

  return read(line.text);
}

function readAccessKey(text) {
  const match = text.replace(/\s/g, '').match(/\d{44}/);
  return match ? match[0] : null;
}

function readTaxId(text) {
  const match = text.match(cnpjPattern);
  return match ? match[0] : null;
}

function readNumber(text) {
  const normalized = text.normalize('NFD').replace(/\p{M}/gu, '');
  const match = normalized.match(/(?:nf-e|n[oº])\s*(\d+)/i);
  return match ? match[1] : null;
}

function readDate(text) {
  const match = text.match(datePattern);
  return match ? match[0] : null;
}

function readTotal(text) {
  const matches = [...text.matchAll(amountPattern())];
  if (matches.length === 0) {
    return null;
  }

  return toNumber(matches[matches.length - 1][0]);
}

function parseItem(line) {
  const matches = [...line.text.matchAll(amountPattern())];
  if (matches.length === 0) {
    return null;
  }

  const amountMatch = matches[matches.length - 1];
  const tokens = line.text.slice(0, amountMatch.index).trim().split(/\s+/);
  const quantityToken = tokens[tokens.length - 1];
  if (tokens.length < 2 || !/^\d+$/.test(quantityToken)) {
    return null;
  }

  return {
    code: tokens[0],
    description: tokens.slice(1, -1).join(' '),
    quantity: Number(quantityToken),
    amount: toNumber(amountMatch[0]),
    confidence: line.confidence
  };
}

function toNumber(token) {
  return Number(token.replace(/\./g, '').replace(',', '.'));
}
