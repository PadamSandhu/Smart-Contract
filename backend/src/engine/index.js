'use strict';

const { JURISDICTIONS, getJurisdictionProfile, listJurisdictionProfiles } = require('./jurisdictions');
const { amountToWords, integerToWords } = require('./currencyWords');
const {
  SCHEMA_VERSION,
  GENESIS_AUDIT_HASH,
  canonicalize,
  sha256Hex,
  computeAgreementDigest,
  computeAuditEntryHash
} = require('./canonicalHash');
const { roundCents, validateLeaseInput } = require('./validator');
const { formatPremisesAddress, synthesizeClauses } = require('./clauses');

function evaluateLeaseAgreement(input, options) {
  const validation = validateLeaseInput(input, options);
  if (!validation.valid) {
    return {
      valid: false,
      errors: validation.errors,
      warnings: validation.warnings,
      normalized: null,
      clauses: [],
      summary: null,
      digest: null
    };
  }

  const normalized = validation.normalized;
  const clauses = synthesizeClauses(normalized, validation.warnings);
  const digest = computeAgreementDigest({
    schemaVersion: SCHEMA_VERSION,
    normalized: normalized,
    clauses: clauses
  });

  const totalUpfrontDeposits = roundCents(
    normalized.financials.securityDeposit +
      normalized.financials.keyDeposit +
      normalized.financials.petDeposit
  );

  const summary = {
    jurisdiction: normalized.jurisdiction,
    jurisdictionName: normalized.jurisdictionName,
    statute: normalized.statute,
    currency: normalized.currency,
    premisesAddress: formatPremisesAddress(normalized.property),
    landlordCount: normalized.landlords.length,
    tenantCount: normalized.tenants.length,
    termType: normalized.term.type,
    startDate: normalized.term.startDate,
    endDate: normalized.term.endDate,
    durationDays: normalized.term.durationDays,
    monthlyRent: normalized.financials.monthlyRent,
    monthlyRentWords: normalized.financials.monthlyRentWords,
    totalUpfrontDeposits: totalUpfrontDeposits,
    maxAllowedSecurityDeposit: normalized.financials.maxAllowedSecurityDeposit,
    clauseCount: clauses.length
  };

  return {
    valid: true,
    errors: [],
    warnings: validation.warnings,
    normalized: normalized,
    clauses: clauses,
    summary: summary,
    digest: digest
  };
}

module.exports = {
  SCHEMA_VERSION,
  GENESIS_AUDIT_HASH,
  JURISDICTIONS,
  getJurisdictionProfile,
  listJurisdictionProfiles,
  amountToWords,
  integerToWords,
  canonicalize,
  sha256Hex,
  computeAgreementDigest,
  computeAuditEntryHash,
  validateLeaseInput,
  synthesizeClauses,
  evaluateLeaseAgreement
};
