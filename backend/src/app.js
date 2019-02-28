'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { createAgreementStore } = require('./store/agreementStore');
const { createAgreementsRouter } = require('./routes/agreements');

function createApp(options) {
  const opts = options || {};
  const app = express();
  const store = opts.store || createAgreementStore();
  const defaultJurisdiction = opts.defaultJurisdiction || process.env.DEFAULT_JURISDICTION || 'ON';
  const corsOrigin = opts.corsOrigin || process.env.CORS_ORIGIN || true;

  app.disable('x-powered-by');
  app.set('views', path.join(__dirname, 'views'));
  app.set('view engine', 'ejs');

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer'
    });
    next();
  });

  app.use(
    cors({
      origin: corsOrigin,
      methods: ['GET', 'POST', 'OPTIONS']
    })
  );

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      agreementsStored: store.size()
    });
  });

  app.use(
    '/api',
    createAgreementsRouter({
      store: store,
      defaultJurisdiction: defaultJurisdiction
    })
  );

  app.use('/api', (req, res) => {
    res.status(404).json({
      error: 'API endpoint not found'
    });
  });

  const frontendBuildDir = path.resolve(__dirname, '..', '..', 'frontend', 'build');
  const frontendIndex = path.join(frontendBuildDir, 'index.html');
  if (fs.existsSync(frontendIndex)) {
    app.use(express.static(frontendBuildDir));
    app.get('*', (req, res) => {
      res.sendFile(frontendIndex);
    });
  }

  app.use((err, req, res, next) => {
    if (err && (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400))) {
      return res.status(400).json({
        error: 'Malformed JSON request body'
      });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({
        error: 'Request payload exceeds 100kb limit'
      });
    }
    return res.status(500).json({
      error: 'Internal server error'
    });
  });

  return app;
}

module.exports = {
  createApp
};
