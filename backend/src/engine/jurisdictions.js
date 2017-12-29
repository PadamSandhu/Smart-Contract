'use strict';

const JURISDICTIONS = Object.freeze({
  ON: Object.freeze({
    code: 'ON',
    name: 'Ontario',
    statute: 'Residential Tenancies Act, 2006 (S.O. 2006, c. 17)',
    currency: 'CAD',
    maxSecurityDepositMonths: 1.0,
    maxFurnishedSecurityDepositMonths: 1.0,
    allowPetDeposit: false,
    maxPetDepositMonths: 0,
    maxKeyDepositAmount: 200,
    voidNoPetClauseUnlessCondo: true,
    minTerminationNoticeDays: 60,
    minEntryNoticeHours: 24,
    forbidBlanketSubletBanOnFixedTerm: true,
    postalPattern: /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/,
    postalExample: 'M5V 2T6'
  }),
  BC: Object.freeze({
    code: 'BC',
    name: 'British Columbia',
    statute: 'Residential Tenancy Act (SBC 2002, c. 78)',
    currency: 'CAD',
    maxSecurityDepositMonths: 0.5,
    maxFurnishedSecurityDepositMonths: 0.5,
    allowPetDeposit: true,
    maxPetDepositMonths: 0.5,
    maxKeyDepositAmount: 150,
    voidNoPetClauseUnlessCondo: false,
    minTerminationNoticeDays: 30,
    minEntryNoticeHours: 24,
    forbidBlanketSubletBanOnFixedTerm: true,
    postalPattern: /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/,
    postalExample: 'V6B 1A1'
  }),
  NY: Object.freeze({
    code: 'NY',
    name: 'New York',
    statute: 'NY General Obligations Law s. 7-108 & Real Property Law s. 226-b',
    currency: 'USD',
    maxSecurityDepositMonths: 1.0,
    maxFurnishedSecurityDepositMonths: 1.0,
    allowPetDeposit: false,
    maxPetDepositMonths: 0,
    maxKeyDepositAmount: 150,
    voidNoPetClauseUnlessCondo: false,
    minTerminationNoticeDays: 30,
    minEntryNoticeHours: 24,
    forbidBlanketSubletBanOnFixedTerm: true,
    postalPattern: /^\d{5}(-\d{4})?$/,
    postalExample: '10001'
  }),
  CA: Object.freeze({
    code: 'CA',
    name: 'California',
    statute: 'California Civil Code ss. 1941-1954',
    currency: 'USD',
    maxSecurityDepositMonths: 2.0,
    maxFurnishedSecurityDepositMonths: 3.0,
    allowPetDeposit: true,
    maxPetDepositMonths: 0.5,
    combinePetIntoSecurityCap: true,
    maxKeyDepositAmount: 200,
    voidNoPetClauseUnlessCondo: false,
    minTerminationNoticeDays: 30,
    minEntryNoticeHours: 24,
    forbidBlanketSubletBanOnFixedTerm: false,
    postalPattern: /^\d{5}(-\d{4})?$/,
    postalExample: '94105'
  }),
  DEFAULT: Object.freeze({
    code: 'DEFAULT',
    name: 'General Residential Standard',
    statute: 'Uniform Residential Landlord and Tenant Baseline',
    currency: 'USD',
    maxSecurityDepositMonths: 1.5,
    maxFurnishedSecurityDepositMonths: 2.0,
    allowPetDeposit: true,
    maxPetDepositMonths: 0.5,
    maxKeyDepositAmount: 200,
    voidNoPetClauseUnlessCondo: false,
    minTerminationNoticeDays: 30,
    minEntryNoticeHours: 24,
    forbidBlanketSubletBanOnFixedTerm: false,
    postalPattern: /^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/,
    postalExample: '10001'
  })
});

function getJurisdictionProfile(code) {
  if (typeof code !== 'string') {
    return null;
  }
  const key = code.trim().toUpperCase();
  return Object.prototype.hasOwnProperty.call(JURISDICTIONS, key) ? JURISDICTIONS[key] : null;
}

function listJurisdictionProfiles() {
  return Object.keys(JURISDICTIONS).map((key) => {
    const profile = JURISDICTIONS[key];
    return {
      code: profile.code,
      name: profile.name,
      statute: profile.statute,
      currency: profile.currency,
      maxSecurityDepositMonths: profile.maxSecurityDepositMonths,
      maxFurnishedSecurityDepositMonths: profile.maxFurnishedSecurityDepositMonths,
      allowPetDeposit: profile.allowPetDeposit,
      maxPetDepositMonths: profile.maxPetDepositMonths,
      maxKeyDepositAmount: profile.maxKeyDepositAmount,
      voidNoPetClauseUnlessCondo: profile.voidNoPetClauseUnlessCondo,
      minTerminationNoticeDays: profile.minTerminationNoticeDays,
      minEntryNoticeHours: profile.minEntryNoticeHours,
      forbidBlanketSubletBanOnFixedTerm: profile.forbidBlanketSubletBanOnFixedTerm,
      postalExample: profile.postalExample
    };
  });
}

module.exports = {
  JURISDICTIONS,
  getJurisdictionProfile,
  listJurisdictionProfiles
};
