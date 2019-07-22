'use strict';

const assert = require('assert');
const {
  GENESIS_AUDIT_HASH,
  canonicalize,
  evaluateLeaseAgreement
} = require('../backend/src/engine');
const {
  createAgreementStore,
  verifyAgreementIntegrity
} = require('../backend/src/store/agreementStore');

function sampleLeasePayload() {
  return {
    jurisdiction: 'ON',
    landlords: [
      { fullName: 'Nadia Alvarez', email: 'nadia@example.com', phone: '416-555-0101' }
    ],
    tenants: [
      { fullName: 'Liam Patel', email: 'liam@example.com', phone: '416-555-0102' }
    ],
    property: {
      streetAddress: '18 Harbour Square',
      unit: '902',
      city: 'Toronto',
      region: 'Ontario',
      postalCode: 'm5j 2g2',
      permittedUse: 'residential',
      furnished: false,
      condoRulesApply: true,
      parkingSpaces: 1,
      keySets: 2
    },
    term: {
      type: 'fixed',
      startDate: '2019-10-01',
      endDate: '2020-09-30',
      signingDate: '2019-07-21'
    },
    financials: {
      monthlyRent: 2400,
      paymentDueDay: 1,
      paymentMethod: 'e-transfer',
      securityDeposit: 2400,
      keyDeposit: 100,
      petDeposit: 0
    },
    clauses: {
      noticePeriodDays: 60,
      entryNoticeHours: 24,
      petsPolicy: 'restricted',
      petsDetails: 'Subject to condo declaration pet weight rules.',
      smokingPolicy: 'prohibited',
      subletPolicy: 'written-consent',
      utilities: [
        { name: 'Electricity', responsibleParty: 'tenant', tenantSharePercent: 100 },
        { name: 'Water', responsibleParty: 'landlord', tenantSharePercent: 0 }
      ]
    }
  };
}

describe('Canonical SHA-256 Digest & Tamper-Evident Audit Chain', () => {
  it('produces identical canonical JSON and SHA-256 digests regardless of object key order or Unicode form', () => {
    const first = {
      z: 1,
      a: {
        city: 'Montr\u00e9al',
        amount: -0
      }
    };
    const second = {
      a: {
        amount: 0,
        city: 'Montre\u0301al'
      },
      z: 1,
      ignoredUndefined: undefined
    };

    assert.strictEqual(canonicalize(first), canonicalize(second));

    const leaseA = sampleLeasePayload();
    const leaseB = {
      clauses: leaseA.clauses,
      financials: {
        petDeposit: '0',
        keyDeposit: '100',
        securityDeposit: '2400.00',
        paymentMethod: 'e-transfer',
        paymentDueDay: '1',
        monthlyRent: '2400'
      },
      term: leaseA.term,
      property: Object.assign({}, leaseA.property, {
        streetAddress: '  18   Harbour Square ',
        postalCode: 'M5J 2G2'
      }),
      tenants: leaseA.tenants,
      landlords: leaseA.landlords,
      jurisdiction: 'on'
    };

    const evalA = evaluateLeaseAgreement(leaseA);
    const evalB = evaluateLeaseAgreement(leaseB);

    assert.strictEqual(evalA.valid, true);
    assert.strictEqual(evalB.valid, true);
    assert.strictEqual(evalA.digest.termsHash, evalB.digest.termsHash);
    assert.strictEqual(evalA.digest.clausesHash, evalB.digest.clausesHash);
    assert.strictEqual(evalA.digest.agreementHash, evalB.digest.agreementHash);
  });

  it('changes SHA-256 digest when any material lease term changes', () => {
    const baseEval = evaluateLeaseAgreement(sampleLeasePayload());
    const modifiedPayload = sampleLeasePayload();
    modifiedPayload.financials.monthlyRent = 2400.01;
    const modifiedEval = evaluateLeaseAgreement(modifiedPayload);

    assert.notStrictEqual(baseEval.digest.termsHash, modifiedEval.digest.termsHash);
    assert.notStrictEqual(baseEval.digest.clausesHash, modifiedEval.digest.clausesHash);
    assert.notStrictEqual(baseEval.digest.agreementHash, modifiedEval.digest.agreementHash);
  });

  it('chains audit entries cryptographically and detects term or audit log tampering', () => {
    let clockStep = 0;
    const timestamps = [
      '2019-07-21T20:10:15.000Z',
      '2019-07-21T20:12:44.000Z',
      '2019-07-21T20:15:09.000Z'
    ];
    const store = createAgreementStore({
      now: () => timestamps[clockStep++] || '2019-07-21T20:20:00.000Z',
      generateId: () => 'agr_fixedtest000001'
    });

    const evaluation = evaluateLeaseAgreement(sampleLeasePayload());
    const created = store.create(evaluation);

    assert.strictEqual(created.record.id, 'agr_fixedtest000001');
    assert.strictEqual(created.integrity.verified, true);
    assert.strictEqual(created.record.auditTrail.length, 1);
    assert.strictEqual(created.record.auditTrail[0].previousAuditHash, GENESIS_AUDIT_HASH);

    const rendered = store.recordEvent(created.record.id, 'DOCUMENT_RENDERED');
    assert.strictEqual(rendered.integrity.verified, true);
    assert.strictEqual(rendered.record.auditTrail.length, 2);
    assert.strictEqual(
      rendered.record.auditTrail[1].previousAuditHash,
      rendered.record.auditTrail[0].entryHash
    );

    created.record.normalized.financials.monthlyRent = 9999;
    const cleanFetch = store.getById(created.record.id);
    assert.strictEqual(cleanFetch.record.normalized.financials.monthlyRent, 2400);
    assert.strictEqual(cleanFetch.integrity.verified, true);

    const tamperedTerms = JSON.parse(JSON.stringify(rendered.record));
    tamperedTerms.normalized.financials.monthlyRent = 1950;
    const tamperedTermsCheck = verifyAgreementIntegrity(tamperedTerms);
    assert.strictEqual(tamperedTermsCheck.verified, false);
    assert.strictEqual(tamperedTermsCheck.reason, 'AGREEMENT_DIGEST_MISMATCH');

    const tamperedAudit = JSON.parse(JSON.stringify(rendered.record));
    tamperedAudit.auditTrail[1].timestamp = '2019-07-21T23:59:59.000Z';
    const tamperedAuditCheck = verifyAgreementIntegrity(tamperedAudit);
    assert.strictEqual(tamperedAuditCheck.verified, false);
    assert.strictEqual(tamperedAuditCheck.reason, 'AUDIT_ENTRY_HASH_MISMATCH');

    const brokenChain = JSON.parse(JSON.stringify(rendered.record));
    brokenChain.auditTrail[1].previousAuditHash = 'f'.repeat(64);
    const brokenChainCheck = verifyAgreementIntegrity(brokenChain);
    assert.strictEqual(brokenChainCheck.verified, false);
    assert.strictEqual(brokenChainCheck.reason, 'AUDIT_CHAIN_BROKEN');
  });
});
