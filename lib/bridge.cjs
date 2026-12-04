const path = require('node:path');
const { pathToFileURL } = require('node:url');

module.exports = {
  ping: (callback) => callback(null, 'ok'),
  extractInvoice: (callback, source) => {
    import(pathToFileURL(path.join(__dirname, 'src', 'extract.js')).href)
      .then((module) => module.extractInvoice(source))
      .then((value) => callback(null, value))
      .catch((error) => callback(error));
  }
};
