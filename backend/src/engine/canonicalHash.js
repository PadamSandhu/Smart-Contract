'use strict';

const crypto = require('crypto');

const SCHEMA_VERSION = '1.0.0';
const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const GENESIS_AUDIT_HASH = '0'.repeat(64);

// Lexicographical key sorting + Unicode NFC ensures identical SHA-256 digests across JS runtimes.
function canonicalize(value) {
  if (value === null) {
    return 'null';
  }

  const type = typeof value;

  if (type === 'boolean') {
    return value ? 'true' : 'false';
  }

  if (type === 'number') {
    if (!Number.isFinite(value)) {
      throw new TypeError('Cannot canonicalize non-finite numeric value');
    }
    const normalizedNumber = Object.is(value, -0) ? 0 : value;
    return JSON.stringify(normalizedNumber);
  }

  if (type === 'string') {
    return JSON.stringify(value.normalize('NFC'));
  }

  if (Array.isArray(value)) {
    const items = value.map((item) => (item === undefined ? 'null' : canonicalize(item)));
    return '[' + items.join(',') + ']';
  }

  if (type === 'object') {
    const keys = Object.keys(value)
      .filter((key) => !FORBIDDEN_KEYS.has(key) && value[key] !== undefined)
      .sort();
    const pairs = keys.map((key) => JSON.stringify(key.normalize('NFC')) + ':' + canonicalize(value[key]));
    return '{' + pairs.join(',') + '}';
  }

  throw new TypeError('Unsupported type in canonical serializer: ' + type);
}

function sha256Hex(input) {
  return crypto.createHash('sha256').update(String(input), 'utf8').digest('hex');
}

function computeAgreementDigest(payload) {
  const schemaVersion = payload.schemaVersion || SCHEMA_VERSION;
  const termsHash = sha256Hex(canonicalize(payload.normalized));
  const clausesHash = sha256Hex(canonicalize(payload.clauses));
  const agreementHash = sha256Hex(
    canonicalize({
      schemaVersion: schemaVersion,
      termsHash: termsHash,
      clausesHash: clausesHash,
      normalized: payload.normalized,
      clauses: payload.clauses
    })
  );

  return {
    algorithm: 'SHA-256',
    schemaVersion: schemaVersion,
    agreementHash: agreementHash,
    termsHash: termsHash,
    clausesHash: clausesHash
  };
}

function computeAuditEntryHash(entry) {
  return sha256Hex(
    canonicalize({
      sequence: entry.sequence,
      action: entry.action,
      timestamp: entry.timestamp,
      agreementHash: entry.agreementHash,
      previousAuditHash: entry.previousAuditHash
    })
  );
}

module.exports = {
  SCHEMA_VERSION,
  GENESIS_AUDIT_HASH,
  canonicalize,
  sha256Hex,
  computeAgreementDigest,
  computeAuditEntryHash
};
