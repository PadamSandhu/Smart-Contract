'use strict';

const express = require('express');
const { evaluateLeaseAgreement, listJurisdictionProfiles } = require('../engine');

function createAgreementsRouter(dependencies) {
  const router = express.Router();
  const store = dependencies.store;
  const defaultJurisdiction = dependencies.defaultJurisdiction || 'ON';

  router.get('/jurisdictions', (req, res) => {
    res.status(200).json({
      defaultJurisdiction: defaultJurisdiction,
      jurisdictions: listJurisdictionProfiles()
    });
  });

  router.post('/agreements/validate', (req, res) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        valid: false,
        errors: [
          {
            field: 'root',
            code: 'INVALID_PAYLOAD',
            message: 'Request body must be a JSON object.'
          }
        ],
        warnings: []
      });
    }

    const evaluation = evaluateLeaseAgreement(req.body, {
      defaultJurisdiction: defaultJurisdiction
    });
    return res.status(200).json(evaluation);
  });

  router.post('/agreements', (req, res) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        valid: false,
        errors: [
          {
            field: 'root',
            code: 'INVALID_PAYLOAD',
            message: 'Request body must be a JSON object.'
          }
        ],
        warnings: []
      });
    }

    const evaluation = evaluateLeaseAgreement(req.body, {
      defaultJurisdiction: defaultJurisdiction
    });

    if (!evaluation.valid) {
      return res.status(422).json({
        valid: false,
        errors: evaluation.errors,
        warnings: evaluation.warnings
      });
    }

    const created = store.create(evaluation);
    res.set('Location', '/api/agreements/' + created.record.id);
    return res.status(201).json(
      Object.assign({}, created.record, {
        integrity: created.integrity
      })
    );
  });

  router.get('/agreements/:id', (req, res) => {
    const found = store.getById(req.params.id);
    if (!found) {
      return res.status(404).json({
        error: 'Agreement not found'
      });
    }

    return res.status(200).json(
      Object.assign({}, found.record, {
        integrity: found.integrity
      })
    );
  });

  router.get('/agreements/:id/document', (req, res, next) => {
    const updated = store.recordEvent(req.params.id, 'DOCUMENT_RENDERED');
    if (!updated) {
      return res.status(404).json({
        error: 'Agreement not found'
      });
    }

    res.set({
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Cache-Control': 'no-store'
    });

    return res.render(
      'agreementDocument',
      {
        agreement: updated.record,
        integrity: updated.integrity,
        headAuditHash: updated.integrity.headAuditHash || ''
      },
      (err, html) => {
        if (err) {
          return next(err);
        }
        return res.status(200).type('html').send(html);
      }
    );
  });

  return router;
}

module.exports = {
  createAgreementsRouter
};
