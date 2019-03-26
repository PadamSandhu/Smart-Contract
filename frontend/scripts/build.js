'use strict';

const fs = require('fs');
const path = require('path');
const rollup = require('rollup');
const config = require('../rollup.config');

async function buildFrontend() {
  const buildDir = path.join(__dirname, '..', 'build');
  fs.mkdirSync(buildDir, { recursive: true });

  const bundle = await rollup.rollup(config);
  await bundle.write(config.output);

  fs.copyFileSync(
    path.join(__dirname, '..', 'public', 'index.html'),
    path.join(buildDir, 'index.html')
  );
  fs.copyFileSync(
    path.join(__dirname, '..', 'src', 'App.css'),
    path.join(buildDir, 'App.css')
  );

  process.stdout.write('Frontend bundle written to ' + buildDir + '\n');
}

buildFrontend().catch((err) => {
  process.stderr.write((err && err.stack ? err.stack : String(err)) + '\n');
  process.exit(1);
});
