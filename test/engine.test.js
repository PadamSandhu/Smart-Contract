'use strict';

const assert = require('assert');
const {
  amountToWords,
  evaluateLeaseAgreement
} = require('../backend/src/engine');

function buildValidOntarioLease(overrides) {
  const base = {
    jurisdiction: 'ON',
    landlords: [
      { fullName: 'Evelyn Vance', email: 'evelyn.vance@example.com', phone: '416-555-0142' }
    ],
    tenants: [
      { fullName: 'Marcus Chen', email: 'marcus.chen@example.com', phone: '416-555-0198' }
    ],
    property: {
      streetAddress: '240 King Street West',
      unit: 'Suite 1408',
      city: 'Toronto',
      region: 'Ontario',
      postalCode: 'M5H 3T4',
      permittedUse: 'residential',
      furnished: false,
      condoRulesApply: false,
      parkingSpaces: 1,
      keySets: 2
    },
    term: {
      type: 'fixed',
      startDate: '2019-09-01',
      endDate: '2020-08-31',
      signingDate: '2019-07-21'
    },
    financials: {
      monthlyRent: 2200,
      paymentDueDay: 1,
      paymentMethod: 'e-transfer',
      securityDeposit: 2200,
      keyDeposit: 120,
      petDeposit: 0
    },
    clauses: {
      noticePeriodDays: 60,
      entryNoticeHours: 24,
      petsPolicy: 'permitted',
      petsDetails: 'Up to two indoor household pets.',
      smokingPolicy: 'prohibited',
      subletPolicy: 'written-consent',
      structuralRepairsResponsibility: 'landlord',
      utilities: [
        { name: 'Electricity', responsibleParty: 'tenant', tenantSharePercent: 100 },
        { name: 'Heat / Gas', responsibleParty: 'landlord', tenantSharePercent: 0 },
        { name: 'Water & Sewage', responsibleParty: 'shared', tenantSharePercent: 40 }
      ],
      additionalTerms: [
        'Tenant shall maintain tenant liability coverage during the lease term.'
      ]
    }
  };
  return Object.assign({}, base, overrides || {});
}

describe('Lease Validation & Clause Synthesis Engine', () => {
  describe('amountToWords currency formatter', () => {
    it('formats whole dollar and fractional cent values accurately', () => {
      assert.strictEqual(amountToWords(0), 'Zero Dollars and Zero Cents');
      assert.strictEqual(amountToWords(1), 'One Dollar and Zero Cents');
      assert.strictEqual(amountToWords(0.01), 'Zero Dollars and One Cent');
      assert.strictEqual(amountToWords(1600), 'One Thousand Six Hundred Dollars and Zero Cents');
      assert.strictEqual(
        amountToWords(2450.75),
        'Two Thousand Four Hundred Fifty Dollars and Seventy-Five Cents'
      );
    });

    it('rejects negative or non-finite values', () => {
      assert.throws(() => amountToWords(-5), RangeError);
      assert.throws(() => amountToWords(Number.NaN), RangeError);
      assert.throws(() => amountToWords(1000000000), RangeError);
    });
  });

  describe('valid lease evaluation and clause generation', () => {
    it('evaluates a compliant Ontario fixed-term lease and synthesizes numbered clauses', () => {
      const result = evaluateLeaseAgreement(buildValidOntarioLease());
      assert.strictEqual(result.valid, true);
      assert.strictEqual(result.errors.length, 0);
      assert.strictEqual(result.clauses.length, 12);
      assert.strictEqual(result.summary.currency, 'CAD');
      assert.strictEqual(result.summary.durationDays, 365);
      assert.strictEqual(result.summary.totalUpfrontDeposits, 2320);
      assert.strictEqual(
        result.normalized.financials.monthlyRentWords,
        'Two Thousand Two Hundred Dollars and Zero Cents'
      );
      assert.strictEqual(result.normalized.clauses.utilities[2].landlordSharePercent, 60);
      assert.ok(result.clauses[5].text.includes('40% Tenant / 60% Landlord'));
      assert.ok(/^[a-f0-9]{64}$/.test(result.digest.agreementHash));
    });

    it('supports periodic month-to-month leases without an endDate', () => {
      const input = buildValidOntarioLease({
        term: {
          type: 'month-to-month',
          startDate: '2019-09-01',
          endDate: null,
          signingDate: '2019-08-15'
        }
      });
      const result = evaluateLeaseAgreement(input);
      assert.strictEqual(result.valid, true);
      assert.strictEqual(result.normalized.term.endDate, null);
      assert.ok(result.clauses[2].text.includes('periodic month-to-month basis'));
    });

    it('supports California furnished 3x deposit cap and combined security + pet cap', () => {
      const furnishedOk = buildValidOntarioLease({
        jurisdiction: 'CA',
        property: {
          streetAddress: '742 Market Street',
          unit: 'Apt 5B',
          city: 'San Francisco',
          region: 'California',
          postalCode: '94103',
          permittedUse: 'residential',
          furnished: true,
          condoRulesApply: false,
          parkingSpaces: 1,
          keySets: 2
        },
        financials: {
          monthlyRent: 3000,
          paymentDueDay: 1,
          paymentMethod: 'eft',
          securityDeposit: 8000,
          keyDeposit: 100,
          petDeposit: 1000
        },
        clauses: {
          noticePeriodDays: 30,
          entryNoticeHours: 24,
          petsPolicy: 'permitted',
          smokingPolicy: 'prohibited',
          subletPolicy: 'prohibited',
          utilities: [{ name: 'Electricity', responsibleParty: 'tenant', tenantSharePercent: 100 }]
        }
      });
      const okResult = evaluateLeaseAgreement(furnishedOk);
      assert.strictEqual(okResult.valid, true);
      assert.strictEqual(okResult.summary.maxAllowedSecurityDeposit, 9000);

      const combinedExceeded = JSON.parse(JSON.stringify(furnishedOk));
      combinedExceeded.financials.securityDeposit = 8500;
      combinedExceeded.financials.petDeposit = 1000;
      const failResult = evaluateLeaseAgreement(combinedExceeded);
      assert.strictEqual(failResult.valid, false);
      assert.ok(failResult.errors.some((e) => e.code === 'COMBINED_DEPOSIT_EXCEEDS_CAP'));
    });
  });

  describe('date, statutory deposit, notice, and clause rule enforcement', () => {
    it('rejects endDate equal to or earlier than startDate and impossible calendar dates', () => {
      const sameDay = evaluateLeaseAgreement(
        buildValidOntarioLease({
          term: { type: 'fixed', startDate: '2019-09-01', endDate: '2019-09-01' }
        })
      );
      assert.strictEqual(sameDay.valid, false);
      assert.ok(sameDay.errors.some((e) => e.code === 'END_DATE_BEFORE_START'));

      const earlier = evaluateLeaseAgreement(
        buildValidOntarioLease({
          term: { type: 'fixed', startDate: '2019-09-01', endDate: '2019-08-31' }
        })
      );
      assert.strictEqual(earlier.valid, false);
      assert.ok(earlier.errors.some((e) => e.code === 'END_DATE_BEFORE_START'));

      const badCalendar = evaluateLeaseAgreement(
        buildValidOntarioLease({
          term: { type: 'fixed', startDate: '2019-02-29', endDate: '2020-02-28' }
        })
      );
      assert.strictEqual(badCalendar.valid, false);
      assert.ok(badCalendar.errors.some((e) => e.code === 'INVALID_START_DATE'));
    });

    it('enforces Ontario 1x rent deposit cap, key deposit cap, and prohibition on pet deposits', () => {
      const illegalDeposits = evaluateLeaseAgreement(
        buildValidOntarioLease({
          financials: {
            monthlyRent: 2000,
            paymentDueDay: 1,
            paymentMethod: 'e-transfer',
            securityDeposit: 2000.01,
            keyDeposit: 250,
            petDeposit: 300
          }
        })
      );
      assert.strictEqual(illegalDeposits.valid, false);
      const codes = illegalDeposits.errors.map((e) => e.code);
      assert.ok(codes.includes('SECURITY_DEPOSIT_EXCEEDS_CAP'));
      assert.ok(codes.includes('KEY_DEPOSIT_EXCEEDS_CAP'));
      assert.ok(codes.includes('STATUTORY_PET_DEPOSIT_PROHIBITED'));
    });

    it('enforces British Columbia 0.5x security and pet deposit caps', () => {
      const bcFail = evaluateLeaseAgreement(
        buildValidOntarioLease({
          jurisdiction: 'BC',
          property: {
            streetAddress: '800 Robson Street',
            city: 'Vancouver',
            region: 'British Columbia',
            postalCode: 'V6Z 3B7',
            permittedUse: 'residential'
          },
          financials: {
            monthlyRent: 2000,
            paymentDueDay: 1,
            paymentMethod: 'eft',
            securityDeposit: 1200,
            keyDeposit: 50,
            petDeposit: 1100
          }
        })
      );
      assert.strictEqual(bcFail.valid, false);
      const codes = bcFail.errors.map((e) => e.code);
      assert.ok(codes.includes('SECURITY_DEPOSIT_EXCEEDS_CAP'));
      assert.ok(codes.includes('PET_DEPOSIT_EXCEEDS_CAP'));
    });

    it('emits Ontario RTA s. 14 override warning on non-condo no-pet clauses', () => {
      const noPets = buildValidOntarioLease();
      noPets.clauses.petsPolicy = 'prohibited';
      noPets.property.condoRulesApply = false;

      const result = evaluateLeaseAgreement(noPets);
      assert.strictEqual(result.valid, true);
      assert.ok(result.warnings.some((w) => w.code === 'ONTARIO_NO_PET_CLAUSE_VOID'));
      const petClause = result.clauses.find((c) => c.id === 'conduct-pets-smoking');
      assert.ok(petClause.text.includes('Section 14 of the Ontario Residential Tenancies Act'));
    });

    it('rejects below-minimum notice periods, blanket fixed-term sublet bans, and habitability waivers', () => {
      const badClauses = buildValidOntarioLease();
      badClauses.clauses.noticePeriodDays = 30;
      badClauses.clauses.entryNoticeHours = 12;
      badClauses.clauses.subletPolicy = 'prohibited';
      badClauses.clauses.structuralRepairsResponsibility = 'tenant';

      const result = evaluateLeaseAgreement(badClauses);
      assert.strictEqual(result.valid, false);
      const codes = result.errors.map((e) => e.code);
      assert.ok(codes.includes('NOTICE_PERIOD_BELOW_STATUTORY_MINIMUM'));
      assert.ok(codes.includes('ENTRY_NOTICE_BELOW_STATUTORY_MINIMUM'));
      assert.ok(codes.includes('STATUTORY_SUBLET_RIGHT'));
      assert.ok(codes.includes('UNLAWFUL_HABITABILITY_WAIVER'));
    });

    it('rejects conflicting landlord/tenant identities and invalid utility splits', () => {
      const badPartiesAndUtils = buildValidOntarioLease({
        tenants: [
          { fullName: 'Evelyn Vance', email: 'evelyn.vance@example.com', phone: '416-555-0142' }
        ]
      });
      badPartiesAndUtils.clauses.utilities = [
        { name: 'Electricity', responsibleParty: 'shared', tenantSharePercent: 100 },
        { name: 'electricity', responsibleParty: 'landlord', tenantSharePercent: 0 }
      ];

      const result = evaluateLeaseAgreement(badPartiesAndUtils);
      assert.strictEqual(result.valid, false);
      const codes = result.errors.map((e) => e.code);
      assert.ok(codes.includes('CONFLICTING_PARTY_IDENTITY'));
      assert.ok(codes.includes('INVALID_UTILITY_SPLIT'));
      assert.ok(codes.includes('DUPLICATE_UTILITY'));
    });

    it('enforces New York 1x security deposit cap, residential-only use, and 2-decimal rent precision', () => {
      const nyInvalid = buildValidOntarioLease({
        jurisdiction: 'NY',
        property: {
          streetAddress: '350 Fifth Avenue',
          city: 'New York',
          region: 'New York',
          postalCode: '10118',
          permittedUse: 'commercial'
        },
        financials: {
          monthlyRent: 2800.555,
          paymentDueDay: 31,
          paymentMethod: 'eft',
          securityDeposit: 3000,
          keyDeposit: 50,
          petDeposit: 100
        }
      });

      const res = evaluateLeaseAgreement(nyInvalid);
      assert.strictEqual(res.valid, false);
      const codes = res.errors.map((e) => e.code);
      assert.ok(codes.includes('NON_RESIDENTIAL_USE'));
      assert.ok(codes.includes('INVALID_MONTHLY_RENT'));
      assert.ok(codes.includes('INVALID_PAYMENT_DUE_DAY'));
      assert.ok(codes.includes('STATUTORY_PET_DEPOSIT_PROHIBITED'));

      const nyDepositCap = buildValidOntarioLease({
        jurisdiction: 'NY',
        property: {
          streetAddress: '350 Fifth Avenue',
          city: 'New York',
          region: 'New York',
          postalCode: '10118',
          permittedUse: 'residential'
        },
        financials: {
          monthlyRent: 2800,
          paymentDueDay: 1,
          paymentMethod: 'eft',
          securityDeposit: 2801,
          keyDeposit: 50,
          petDeposit: 0
        },
        clauses: {
          noticePeriodDays: 30,
          entryNoticeHours: 24,
          petsPolicy: 'permitted',
          smokingPolicy: 'prohibited',
          subletPolicy: 'written-consent',
          utilities: [{ name: 'Electricity', responsibleParty: 'tenant', tenantSharePercent: 100 }]
        }
      });

      const capRes = evaluateLeaseAgreement(nyDepositCap);
      assert.strictEqual(capRes.valid, false);
      assert.ok(capRes.errors.some((e) => e.code === 'SECURITY_DEPOSIT_EXCEEDS_CAP'));
    });
  });
});
