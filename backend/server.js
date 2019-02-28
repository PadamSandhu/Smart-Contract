'use strict';

const { createApp } = require('./src/app');

const rawPort = process.env.PORT || '8080';
const port = Number.parseInt(rawPort, 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  process.stderr.write('Invalid PORT value: ' + rawPort + '\n');
  process.exit(1);
}

const app = createApp();

if (require.main === module) {
  app.listen(port, () => {
    process.stdout.write('Smart-Contract server listening on http://localhost:' + port + '\n');
  });
}

module.exports = app;
