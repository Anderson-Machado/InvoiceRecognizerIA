const words = ['chave', 'cnpj', 'nfe', 'emissao', 'total', 'electrolux', 'filtro', 'qtd'];

const cnpjPattern = /\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/;
const datePattern = /\d{2}\/\d{2}\/\d{4}/;
const amountPattern = /\d{1,3}(?:\.\d{3})*,\d{2}/;
const accessKeyPattern = /\d{44}/;

export function lineFeatures(line) {
  const text = normalize(line ?? '');
  const vector = new Array(46).fill(0);
  const length = text.length;
  vector[0] = Math.min(length / 200, 1);
  if (length === 0) {
    return vector;
  }

  let digits = 0;
  for (const char of text) {
    if (char >= '0' && char <= '9') {
      digits += 1;
    }
  }

  vector[1] = digits / length;
  vector[2] = accessKeyPattern.test(text) ? 1 : 0;
  vector[3] = cnpjPattern.test(text) ? 1 : 0;
  vector[4] = datePattern.test(text) ? 1 : 0;
  vector[5] = amountPattern.test(text) ? 1 : 0;

  const searchable = text.replace(/-/g, '');
  words.forEach((word, index) => {
    vector[6 + index] = searchable.includes(word) ? 1 : 0;
  });

  const counts = new Array(32).fill(0);
  if (length >= 3) {
    for (let index = 0; index <= length - 3; index += 1) {
      counts[trigramCode(text.slice(index, index + 3)) % 32] += 1;
    }
  }

  for (let index = 0; index < counts.length; index += 1) {
    vector[14 + index] = counts[index] / length;
  }

  return vector;
}

function normalize(line) {
  return line.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function trigramCode(value) {
  let code = 0;
  for (const char of value) {
    code = (Math.imul(code, 31) + char.codePointAt(0)) >>> 0;
  }
  return code;
}
