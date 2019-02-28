'use strict';

const crypto = require('crypto');
const {
  GENESIS_AUDIT_HASH,
  computeAgreementDigest,
  computeAuditEntryHash
} = require('../engine');

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{4,64}$/;

function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

function verifyAgreementIntegrity(record) {
  if (!record || typeof record !== 'object' || !record.digest || !record.normalized || !Array.isArray(record.clauses)) {
    return {
      verified: false,
      reason: 'MALFORMED_RECORD',
      agreementHash: null,
      headAuditHash: null,
      auditEventsCount: 0
    };
  }

  const expectedDigest = computeAgreementDigest({
    schemaVersion: record.digest.schemaVersion,
    normalized: record.normalized,
    clauses: record.clauses
  });

  if (
    expectedDigest.termsHash !== record.digest.termsHash ||
    expectedDigest.clausesHash !== record.digest.clausesHash ||
    expectedDigest.agreementHash !== record.digest.agreementHash
  ) {
    return {
      verified: false,
      reason: 'AGREEMENT_DIGEST_MISMATCH',
      agreementHash: record.digest.agreementHash,
      expectedAgreementHash: expectedDigest.agreementHash,
      headAuditHash: null,
      auditEventsCount: Array.isArray(record.auditTrail) ? record.auditTrail.length : 0
    };
  }

  if (!Array.isArray(record.auditTrail) || record.auditTrail.length === 0) {
    return {
      verified: false,
      reason: 'EMPTY_AUDIT_TRAIL',
      agreementHash: record.digest.agreementHash,
      headAuditHash: null,
      auditEventsCount: 0
    };
  }

  for (let i = 0; i < record.auditTrail.length; i += 1) {
    const entry = record.auditTrail[i];
    const expectedSequence = i + 1;
    const expectedPreviousHash = i === 0 ? GENESIS_AUDIT_HASH : record.auditTrail[i - 1].entryHash;

    if (
      !entry ||
      entry.sequence !== expectedSequence ||
      entry.previousAuditHash !== expectedPreviousHash ||
      entry.agreementHash !== record.digest.agreementHash
    ) {
      return {
        verified: false,
        reason: 'AUDIT_CHAIN_BROKEN',
        failedSequence: expectedSequence,
        agreementHash: record.digest.agreementHash,
        headAuditHash: null,
        auditEventsCount: record.auditTrail.length
      };
    }

    const expectedEntryHash = computeAuditEntryHash(entry);
    if (expectedEntryHash !== entry.entryHash) {
      return {
        verified: false,
        reason: 'AUDIT_ENTRY_HASH_MISMATCH',
        failedSequence: expectedSequence,
        agreementHash: record.digest.agreementHash,
        headAuditHash: null,
        auditEventsCount: record.auditTrail.length
      };
    }
  }

  const headEntry = record.auditTrail[record.auditTrail.length - 1];
  return {
    verified: true,
    reason: null,
    agreementHash: record.digest.agreementHash,
    headAuditHash: headEntry.entryHash,
    auditEventsCount: record.auditTrail.length
  };
}

function createAgreementStore(options) {
  const opts = options || {};
  const records = new Map();
  const maxRecords = opts.maxRecords || 5000;
  const maxAuditEntries = opts.maxAuditEntries || 256;
  const nowFn = typeof opts.now === 'function' ? opts.now : () => new Date().toISOString();
  const idFn = typeof opts.generateId === 'function'
    ? opts.generateId
    : () => 'agr_' + crypto.randomBytes(8).toString('hex');

  function buildAuditEntry(sequence, action, timestamp, agreementHash, previousAuditHash) {
    const base = {
      sequence: sequence,
      action: action,
      timestamp: timestamp,
      agreementHash: agreementHash,
      previousAuditHash: previousAuditHash
    };
    return Object.assign({}, base, {
      entryHash: computeAuditEntryHash(base)
    });
  }

  function create(evaluation) {
    if (!evaluation || !evaluation.valid || !evaluation.digest) {
      throw new Error('Cannot store an unvalidated agreement');
    }

    if (records.size >= maxRecords) {
      const oldestKey = records.keys().next().value;
      records.delete(oldestKey);
    }

    let id = idFn();
    while (records.has(id)) {
      id = idFn();
    }

    const createdAt = nowFn();
    const genesisEntry = buildAuditEntry(
      1,
      'AGREEMENT_CREATED',
      createdAt,
      evaluation.digest.agreementHash,
      GENESIS_AUDIT_HASH
    );

    const stored = {
      id: id,
      status: 'finalized',
      createdAt: createdAt,
      warnings: cloneData(evaluation.warnings || []),
      normalized: cloneData(evaluation.normalized),
      clauses: cloneData(evaluation.clauses),
      summary: cloneData(evaluation.summary),
      digest: cloneData(evaluation.digest),
      auditTrail: [genesisEntry]
    };

    records.set(id, stored);
    const snapshot = cloneData(stored);
    return {
      record: snapshot,
      integrity: verifyAgreementIntegrity(snapshot)
    };
  }

  function getById(id) {
    if (typeof id !== 'string' || !SAFE_ID_PATTERN.test(id)) {
      return null;
    }
    const stored = records.get(id);
    if (!stored) {
      return null;
    }
    const snapshot = cloneData(stored);
    return {
      record: snapshot,
      integrity: verifyAgreementIntegrity(snapshot)
    };
  }

  function recordEvent(id, action) {
    if (typeof id !== 'string' || !SAFE_ID_PATTERN.test(id)) {
      return null;
    }
    const stored = records.get(id);
    if (!stored) {
      return null;
    }

    if (stored.auditTrail.length < maxAuditEntries) {
      const prev = stored.auditTrail[stored.auditTrail.length - 1];
      const nextEntry = buildAuditEntry(
        stored.auditTrail.length + 1,
        action,
        nowFn(),
        stored.digest.agreementHash,
        prev.entryHash
      );
      stored.auditTrail.push(nextEntry);
    }

    const snapshot = cloneData(stored);
    return {
      record: snapshot,
      integrity: verifyAgreementIntegrity(snapshot)
    };
  }

  return {
    create: create,
    getById: getById,
    recordEvent: recordEvent,
    size: () => records.size
  };
}

module.exports = {
  SAFE_ID_PATTERN,
  verifyAgreementIntegrity,
  createAgreementStore
};
