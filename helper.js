const path = require('path');
const { app } = require('electron');

function getAssetPath(fileName) {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'assets', fileName);
  } else {
    return path.join(__dirname, 'assets', fileName);
  }
}

module.exports = { getAssetPath };