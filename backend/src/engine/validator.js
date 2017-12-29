'use strict';

const { getJurisdictionProfile } = require('./jurisdictions');
const { amountToWords } = require('./currencyWords');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[0-9+(). -]{7,25}$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const CONTROL_CHARS_PATTERN = /[\x00-\x1F\x7F]/g;

const ALLOWED_TERM_TYPES = new Set(['fixed', 'month-to-month']);
const ALLOWED_PAYMENT_METHODS = new Set(['e-transfer', 'eft', 'cheque', 'bank-draft']);
const ALLOWED_PETS_POLICIES = new Set(['permitted', 'restricted', 'prohibited']);
const ALLOWED_SMOKING_POLICIES = new Set(['prohibited', 'outdoor-only', 'permitted']);
const ALLOWED_SUBLET_POLICIES = new Set(['written-consent', 'permitted', 'prohibited']);
const ALLOWED_UTILITY_PARTIES = new Set(['landlord', 'tenant', 'shared']);

function cleanText(value) {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(CONTROL_CHARS_PATTERN, '').replace(/\s+/g, ' ').trim();
}

function roundCents(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function parseMoney(raw) {
  if (typeof raw === 'boolean' || raw === null || raw === undefined || raw === '') {
    return null;
  }
  const num = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isFinite(num)) {
    return null;
  }
  const scaled = num * 100;
  if (Math.abs(scaled - Math.round(scaled)) > 1e-6) {
    return null;
  }
  return roundCents(num);
}

function parseInteger(raw) {
  if (typeof raw === 'boolean' || raw === null || raw === undefined || raw === '') {
    return null;
  }
  const num = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isInteger(num)) {
    return null;
  }
  return num;
}

function parseStrictIsoDate(raw) {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  const match = ISO_DATE_PATTERN.exec(trimmed);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return {
    iso: trimmed,
    epochDays: Math.floor(date.getTime() / 86400000)
  };
}

function validateParties(list, roleLabel, fieldPrefix, errors) {
  if (!Array.isArray(list) || list.length === 0) {
    errors.push({
      field: fieldPrefix,
      code: 'MISSING_' + roleLabel.toUpperCase() + 'S',
      message: 'At least one ' + roleLabel + ' must be specified.'
    });
    return [];
  }

  if (list.length > 10) {
    errors.push({
      field: fieldPrefix,
      code: 'TOO_MANY_' + roleLabel.toUpperCase() + 'S',
      message: 'A lease cannot list more than 10 ' + roleLabel + 's.'
    });
    return [];
  }

  const seenEmails = new Set();
  const normalized = [];

  for (let i = 0; i < list.length; i += 1) {
    const raw = list[i];
    const itemPath = fieldPrefix + '[' + i + ']';
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      errors.push({
        field: itemPath,
        code: 'INVALID_PARTY_OBJECT',
        message: 'Each ' + roleLabel + ' entry must be an object.'
      });
      continue;
    }

    const fullName = cleanText(raw.fullName);
    const email = cleanText(raw.email).toLowerCase();
    const phone = cleanText(raw.phone || '');

    if (fullName.length < 2 || fullName.length > 120) {
      errors.push({
        field: itemPath + '.fullName',
        code: 'INVALID_PARTY_NAME',
        message: 'Enter a full legal name between 2 and 120 characters for ' + roleLabel + ' #' + (i + 1) + '.'
      });
    }

    if (!email || email.length > 160 || !EMAIL_PATTERN.test(email)) {
      errors.push({
        field: itemPath + '.email',
        code: 'INVALID_PARTY_EMAIL',
        message: 'Enter a valid email address for ' + roleLabel + ' #' + (i + 1) + '.'
      });
    } else if (seenEmails.has(email)) {
      errors.push({
        field: itemPath + '.email',
        code: 'DUPLICATE_PARTY_EMAIL',
        message: 'Duplicate email address "' + email + '" within ' + roleLabel + ' list.'
      });
    } else {
      seenEmails.add(email);
    }

    if (phone && !PHONE_PATTERN.test(phone)) {
      errors.push({
        field: itemPath + '.phone',
        code: 'INVALID_PARTY_PHONE',
        message: 'Phone number for ' + roleLabel + ' #' + (i + 1) + ' must be 7 to 25 digits or standard punctuation.'
      });
    }

    normalized.push({
      fullName: fullName,
      email: email,
      phone: phone
    });
  }

  return normalized;
}

function validateLeaseInput(input, options) {
  const opts = options || {};
  const errors = [];
  const warnings = [];

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      valid: false,
      errors: [
        {
          field: 'root',
          code: 'INVALID_PAYLOAD',
          message: 'Agreement payload must be a JSON object.'
        }
      ],
      warnings: [],
      normalized: null
    };
  }

  const rawJurisdiction = input.jurisdiction !== undefined
    ? cleanText(String(input.jurisdiction)).toUpperCase()
    : cleanText(String(opts.defaultJurisdiction || 'ON')).toUpperCase();

  const profile = getJurisdictionProfile(rawJurisdiction);
  if (!profile) {
    errors.push({
      field: 'jurisdiction',
      code: 'UNSUPPORTED_JURISDICTION',
      message: 'Unsupported jurisdiction "' + rawJurisdiction + '". Supported codes: ON, BC, NY, CA, DEFAULT.'
    });
  }

  const activeProfile = profile || getJurisdictionProfile('DEFAULT');

  const landlords = validateParties(input.landlords, 'landlord', 'landlords', errors);
  const tenants = validateParties(input.tenants, 'tenant', 'tenants', errors);

  if (landlords.length > 0 && tenants.length > 0) {
    const landlordEmails = new Set(landlords.map((p) => p.email).filter(Boolean));
    const landlordNames = new Set(landlords.map((p) => p.fullName.toLowerCase()).filter(Boolean));

    for (let i = 0; i < tenants.length; i += 1) {
      const tenant = tenants[i];
      if (
        (tenant.email && landlordEmails.has(tenant.email)) ||
        (tenant.fullName && landlordNames.has(tenant.fullName.toLowerCase()))
      ) {
        errors.push({
          field: 'tenants[' + i + ']',
          code: 'CONFLICTING_PARTY_IDENTITY',
          message: 'A party cannot simultaneously appear as both landlord and tenant on the same lease.'
        });
      }
    }
  }

  const rawProperty = input.property && typeof input.property === 'object' && !Array.isArray(input.property)
    ? input.property
    : {};

  const streetAddress = cleanText(rawProperty.streetAddress);
  const unit = cleanText(rawProperty.unit || '');
  const city = cleanText(rawProperty.city);
  const region = cleanText(rawProperty.region || activeProfile.name);
  const postalCode = cleanText(rawProperty.postalCode).toUpperCase();
  const permittedUse = rawProperty.permittedUse === undefined
    ? 'residential'
    : cleanText(String(rawProperty.permittedUse)).toLowerCase();
  const furnished = Boolean(rawProperty.furnished);
  const condoRulesApply = Boolean(rawProperty.condoRulesApply);
  const parkingSpaces = rawProperty.parkingSpaces === undefined ? 0 : parseInteger(rawProperty.parkingSpaces);
  const keySets = rawProperty.keySets === undefined ? 2 : parseInteger(rawProperty.keySets);

  if (streetAddress.length < 3 || streetAddress.length > 160) {
    errors.push({
      field: 'property.streetAddress',
      code: 'INVALID_STREET_ADDRESS',
      message: 'Street address must be between 3 and 160 characters.'
    });
  }

  if (unit.length > 40) {
    errors.push({
      field: 'property.unit',
      code: 'INVALID_UNIT',
      message: 'Unit identifier cannot exceed 40 characters.'
    });
  }

  if (city.length < 2 || city.length > 80) {
    errors.push({
      field: 'property.city',
      code: 'INVALID_CITY',
      message: 'City must be between 2 and 80 characters.'
    });
  }

  if (region.length < 2 || region.length > 60) {
    errors.push({
      field: 'property.region',
      code: 'INVALID_REGION',
      message: 'Province or state must be between 2 and 60 characters.'
    });
  }

  if (!postalCode || !activeProfile.postalPattern.test(postalCode)) {
    errors.push({
      field: 'property.postalCode',
      code: 'INVALID_POSTAL_CODE',
      message: 'Postal or ZIP code does not match ' + activeProfile.name + ' format (example: ' + activeProfile.postalExample + ').'
    });
  }

  if (permittedUse !== 'residential') {
    errors.push({
      field: 'property.permittedUse',
      code: 'NON_RESIDENTIAL_USE',
      message: 'Premises under a residential tenancy agreement must be designated for residential use.'
    });
  }

  if (parkingSpaces === null || parkingSpaces < 0 || parkingSpaces > 10) {
    errors.push({
      field: 'property.parkingSpaces',
      code: 'INVALID_PARKING_SPACES',
      message: 'Parking spaces must be an integer between 0 and 10.'
    });
  }

  if (keySets === null || keySets < 1 || keySets > 20) {
    errors.push({
      field: 'property.keySets',
      code: 'INVALID_KEY_SETS',
      message: 'Number of key sets must be an integer between 1 and 20.'
    });
  }

  const rawTerm = input.term && typeof input.term === 'object' && !Array.isArray(input.term)
    ? input.term
    : {};

  const termType = rawTerm.type === undefined ? 'fixed' : cleanText(String(rawTerm.type)).toLowerCase();
  if (!ALLOWED_TERM_TYPES.has(termType)) {
    errors.push({
      field: 'term.type',
      code: 'INVALID_TERM_TYPE',
      message: 'Lease term type must be "fixed" or "month-to-month".'
    });
  }

  const parsedStart = parseStrictIsoDate(rawTerm.startDate);
  if (!parsedStart) {
    errors.push({
      field: 'term.startDate',
      code: 'INVALID_START_DATE',
      message: 'Lease startDate must be a valid calendar date in YYYY-MM-DD format.'
    });
  }

  let parsedEnd = null;
  const hasEndDate = rawTerm.endDate !== undefined && rawTerm.endDate !== null && String(rawTerm.endDate).trim() !== '';
  if (termType === 'fixed' || hasEndDate) {
    parsedEnd = parseStrictIsoDate(rawTerm.endDate);
    if (!parsedEnd) {
      errors.push({
        field: 'term.endDate',
        code: 'INVALID_END_DATE',
        message: 'Lease endDate must be a valid calendar date in YYYY-MM-DD format.'
      });
    }
  }

  let durationDays = null;
  if (parsedStart && parsedEnd) {
    if (parsedEnd.epochDays <= parsedStart.epochDays) {
      errors.push({
        field: 'term.endDate',
        code: 'END_DATE_BEFORE_START',
        message: 'Lease endDate must be strictly after startDate.'
      });
    } else {
      durationDays = parsedEnd.epochDays - parsedStart.epochDays;
      if (durationDays > 3653) {
        errors.push({
          field: 'term.endDate',
          code: 'EXCESSIVE_LEASE_TERM',
          message: 'Fixed residential lease term cannot exceed 10 years (3653 days).'
        });
      }
    }
  }

  let signingDateIso = parsedStart ? parsedStart.iso : '';
  if (rawTerm.signingDate !== undefined && rawTerm.signingDate !== null && String(rawTerm.signingDate).trim() !== '') {
    const parsedSigning = parseStrictIsoDate(rawTerm.signingDate);
    if (!parsedSigning) {
      errors.push({
        field: 'term.signingDate',
        code: 'INVALID_SIGNING_DATE',
        message: 'Signing date must be a valid calendar date in YYYY-MM-DD format.'
      });
    } else {
      signingDateIso = parsedSigning.iso;
      if (parsedEnd && parsedSigning.epochDays > parsedEnd.epochDays) {
        errors.push({
          field: 'term.signingDate',
          code: 'SIGNING_DATE_AFTER_END',
          message: 'Signing date cannot be after the lease endDate.'
        });
      }
    }
  }

  const rawFinancials = input.financials && typeof input.financials === 'object' && !Array.isArray(input.financials)
    ? input.financials
    : {};

  const monthlyRent = parseMoney(rawFinancials.monthlyRent);
  const paymentDueDay = rawFinancials.paymentDueDay === undefined ? 1 : parseInteger(rawFinancials.paymentDueDay);
  const paymentMethod = rawFinancials.paymentMethod === undefined
    ? 'e-transfer'
    : cleanText(String(rawFinancials.paymentMethod)).toLowerCase();
  const securityDeposit = rawFinancials.securityDeposit === undefined ? 0 : parseMoney(rawFinancials.securityDeposit);
  const keyDeposit = rawFinancials.keyDeposit === undefined ? 0 : parseMoney(rawFinancials.keyDeposit);
  const petDeposit = rawFinancials.petDeposit === undefined ? 0 : parseMoney(rawFinancials.petDeposit);

  if (monthlyRent === null || monthlyRent <= 0 || monthlyRent > 100000) {
    errors.push({
      field: 'financials.monthlyRent',
      code: 'INVALID_MONTHLY_RENT',
      message: 'Monthly rent must be a positive amount up to 100,000.00 with at most two decimal places.'
    });
  }

  if (paymentDueDay === null || paymentDueDay < 1 || paymentDueDay > 28) {
    errors.push({
      field: 'financials.paymentDueDay',
      code: 'INVALID_PAYMENT_DUE_DAY',
      message: 'Rent due day must be an integer between 1 and 28 so it occurs in every calendar month.'
    });
  }

  if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
    errors.push({
      field: 'financials.paymentMethod',
      code: 'INVALID_PAYMENT_METHOD',
      message: 'Payment method must be one of: e-transfer, eft, cheque, bank-draft.'
    });
  }

  if (securityDeposit === null || securityDeposit < 0) {
    errors.push({
      field: 'financials.securityDeposit',
      code: 'INVALID_SECURITY_DEPOSIT',
      message: 'Security deposit must be a non-negative monetary amount.'
    });
  }

  if (keyDeposit === null || keyDeposit < 0) {
    errors.push({
      field: 'financials.keyDeposit',
      code: 'INVALID_KEY_DEPOSIT',
      message: 'Key deposit must be a non-negative monetary amount.'
    });
  } else if (keyDeposit > activeProfile.maxKeyDepositAmount) {
    errors.push({
      field: 'financials.keyDeposit',
      code: 'KEY_DEPOSIT_EXCEEDS_CAP',
      message: 'Key deposit cannot exceed ' + activeProfile.currency + ' ' + activeProfile.maxKeyDepositAmount.toFixed(2) + ' replacement cap in ' + activeProfile.name + '.'
    });
  }

  if (petDeposit === null || petDeposit < 0) {
    errors.push({
      field: 'financials.petDeposit',
      code: 'INVALID_PET_DEPOSIT',
      message: 'Pet deposit must be a non-negative monetary amount.'
    });
  }

  const rawClauses = input.clauses && typeof input.clauses === 'object' && !Array.isArray(input.clauses)
    ? input.clauses
    : {};

  const noticePeriodDays = rawClauses.noticePeriodDays === undefined
    ? activeProfile.minTerminationNoticeDays
    : parseInteger(rawClauses.noticePeriodDays);
  const entryNoticeHours = rawClauses.entryNoticeHours === undefined
    ? activeProfile.minEntryNoticeHours
    : parseInteger(rawClauses.entryNoticeHours);
  const petsPolicy = rawClauses.petsPolicy === undefined
    ? 'permitted'
    : cleanText(String(rawClauses.petsPolicy)).toLowerCase();
  const petsDetails = cleanText(rawClauses.petsDetails || '');
  const smokingPolicy = rawClauses.smokingPolicy === undefined
    ? 'prohibited'
    : cleanText(String(rawClauses.smokingPolicy)).toLowerCase();
  const subletPolicy = rawClauses.subletPolicy === undefined
    ? 'written-consent'
    : cleanText(String(rawClauses.subletPolicy)).toLowerCase();
  const structuralRepairsResponsibility = rawClauses.structuralRepairsResponsibility === undefined
    ? 'landlord'
    : cleanText(String(rawClauses.structuralRepairsResponsibility)).toLowerCase();

  const maxSecurityMonths = furnished
    ? activeProfile.maxFurnishedSecurityDepositMonths
    : activeProfile.maxSecurityDepositMonths;
  const maxAllowedSecurityDeposit = monthlyRent !== null && monthlyRent > 0
    ? roundCents(monthlyRent * maxSecurityMonths)
    : 0;

  if (monthlyRent !== null && monthlyRent > 0 && securityDeposit !== null && securityDeposit >= 0) {
    if (securityDeposit > maxAllowedSecurityDeposit) {
      errors.push({
        field: 'financials.securityDeposit',
        code: 'SECURITY_DEPOSIT_EXCEEDS_CAP',
        message: activeProfile.name + ' caps security or last-month deposits at ' + maxSecurityMonths + 'x monthly rent (' + activeProfile.currency + ' ' + maxAllowedSecurityDeposit.toFixed(2) + ') under ' + activeProfile.statute + '.'
      });
    }
  }

  if (petDeposit !== null && petDeposit > 0) {
    if (!activeProfile.allowPetDeposit) {
      errors.push({
        field: 'financials.petDeposit',
        code: 'STATUTORY_PET_DEPOSIT_PROHIBITED',
        message: 'Separate pet deposits are prohibited in ' + activeProfile.name + ' under ' + activeProfile.statute + '.'
      });
    } else if (petsPolicy === 'prohibited') {
      errors.push({
        field: 'financials.petDeposit',
        code: 'PET_DEPOSIT_WITH_NO_PETS',
        message: 'A pet deposit cannot be charged when pets are prohibited.'
      });
    } else if (monthlyRent !== null && monthlyRent > 0) {
      const maxPetDeposit = roundCents(monthlyRent * activeProfile.maxPetDepositMonths);
      if (petDeposit > maxPetDeposit) {
        errors.push({
          field: 'financials.petDeposit',
          code: 'PET_DEPOSIT_EXCEEDS_CAP',
          message: activeProfile.name + ' caps pet deposits at ' + activeProfile.maxPetDepositMonths + 'x monthly rent (' + activeProfile.currency + ' ' + maxPetDeposit.toFixed(2) + ').'
        });
      }
      if (
        activeProfile.combinePetIntoSecurityCap &&
        securityDeposit !== null &&
        roundCents(securityDeposit + petDeposit) > maxAllowedSecurityDeposit
      ) {
        errors.push({
          field: 'financials.petDeposit',
          code: 'COMBINED_DEPOSIT_EXCEEDS_CAP',
          message: 'Combined security and pet deposits in ' + activeProfile.name + ' cannot exceed ' + activeProfile.currency + ' ' + maxAllowedSecurityDeposit.toFixed(2) + '.'
        });
      }
    }
  }

  if (noticePeriodDays === null || noticePeriodDays > 365) {
    errors.push({
      field: 'clauses.noticePeriodDays',
      code: 'INVALID_NOTICE_PERIOD',
      message: 'Termination notice period must be an integer up to 365 days.'
    });
  } else if (noticePeriodDays < activeProfile.minTerminationNoticeDays) {
    errors.push({
      field: 'clauses.noticePeriodDays',
      code: 'NOTICE_PERIOD_BELOW_STATUTORY_MINIMUM',
      message: activeProfile.name + ' requires at least ' + activeProfile.minTerminationNoticeDays + ' days termination notice under ' + activeProfile.statute + '.'
    });
  }

  if (entryNoticeHours === null || entryNoticeHours > 168) {
    errors.push({
      field: 'clauses.entryNoticeHours',
      code: 'INVALID_ENTRY_NOTICE',
      message: 'Landlord entry notice must be an integer up to 168 hours.'
    });
  } else if (entryNoticeHours < activeProfile.minEntryNoticeHours) {
    errors.push({
      field: 'clauses.entryNoticeHours',
      code: 'ENTRY_NOTICE_BELOW_STATUTORY_MINIMUM',
      message: activeProfile.name + ' requires at least ' + activeProfile.minEntryNoticeHours + ' hours written notice before non-emergency entry.'
    });
  }

  if (!ALLOWED_PETS_POLICIES.has(petsPolicy)) {
    errors.push({
      field: 'clauses.petsPolicy',
      code: 'INVALID_PETS_POLICY',
      message: 'Pets policy must be one of: permitted, restricted, prohibited.'
    });
  } else if (
    petsPolicy === 'prohibited' &&
    activeProfile.voidNoPetClauseUnlessCondo &&
    !condoRulesApply
  ) {
    warnings.push({
      field: 'clauses.petsPolicy',
      code: 'ONTARIO_NO_PET_CLAUSE_VOID',
      message: 'Under Ontario RTA s. 14, blanket no-pet provisions are unenforceable outside condominium declaration rules; statutory override text will be appended.'
    });
  }

  if (petsDetails.length > 240) {
    errors.push({
      field: 'clauses.petsDetails',
      code: 'INVALID_PETS_DETAILS',
      message: 'Pet policy details cannot exceed 240 characters.'
    });
  }

  if (!ALLOWED_SMOKING_POLICIES.has(smokingPolicy)) {
    errors.push({
      field: 'clauses.smokingPolicy',
      code: 'INVALID_SMOKING_POLICY',
      message: 'Smoking policy must be one of: prohibited, outdoor-only, permitted.'
    });
  }

  if (!ALLOWED_SUBLET_POLICIES.has(subletPolicy)) {
    errors.push({
      field: 'clauses.subletPolicy',
      code: 'INVALID_SUBLET_POLICY',
      message: 'Sublet policy must be one of: written-consent, permitted, prohibited.'
    });
  } else if (
    subletPolicy === 'prohibited' &&
    termType === 'fixed' &&
    activeProfile.forbidBlanketSubletBanOnFixedTerm
  ) {
    errors.push({
      field: 'clauses.subletPolicy',
      code: 'STATUTORY_SUBLET_RIGHT',
      message: activeProfile.name + ' prohibits blanket sublet bans on fixed-term residential leases under ' + activeProfile.statute + '; require written landlord consent instead.'
    });
  }

  if (structuralRepairsResponsibility !== 'landlord') {
    errors.push({
      field: 'clauses.structuralRepairsResponsibility',
      code: 'UNLAWFUL_HABITABILITY_WAIVER',
      message: 'Statutory landlord structural repair and habitability obligations cannot be transferred to the tenant.'
    });
  }

  const rawUtilities = rawClauses.utilities;
  const normalizedUtilities = [];
  if (!Array.isArray(rawUtilities) || rawUtilities.length === 0 || rawUtilities.length > 12) {
    errors.push({
      field: 'clauses.utilities',
      code: 'INVALID_UTILITIES_LIST',
      message: 'Specify between 1 and 12 utility responsibility entries.'
    });
  } else {
    const seenUtilities = new Set();
    for (let i = 0; i < rawUtilities.length; i += 1) {
      const item = rawUtilities[i];
      const uPath = 'clauses.utilities[' + i + ']';
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push({
          field: uPath,
          code: 'INVALID_UTILITY_ENTRY',
          message: 'Each utility entry must be an object.'
        });
        continue;
      }

      const name = cleanText(item.name);
      const responsibleParty = cleanText(String(item.responsibleParty || '')).toLowerCase();
      const rawShare = item.tenantSharePercent;

      if (name.length < 2 || name.length > 50) {
        errors.push({
          field: uPath + '.name',
          code: 'INVALID_UTILITY_NAME',
          message: 'Utility name must be between 2 and 50 characters.'
        });
      } else {
        const lowerName = name.toLowerCase();
        if (seenUtilities.has(lowerName)) {
          errors.push({
            field: uPath + '.name',
            code: 'DUPLICATE_UTILITY',
            message: 'Utility "' + name + '" is listed more than once.'
          });
        } else {
          seenUtilities.add(lowerName);
        }
      }

      if (!ALLOWED_UTILITY_PARTIES.has(responsibleParty)) {
        errors.push({
          field: uPath + '.responsibleParty',
          code: 'INVALID_UTILITY_PARTY',
          message: 'Utility responsibleParty must be landlord, tenant, or shared.'
        });
        continue;
      }

      let tenantSharePercent = responsibleParty === 'tenant' ? 100 : 0;
      if (rawShare !== undefined && rawShare !== null && rawShare !== '') {
        const parsedShare = parseInteger(rawShare);
        if (parsedShare === null || parsedShare < 0 || parsedShare > 100) {
          errors.push({
            field: uPath + '.tenantSharePercent',
            code: 'INVALID_UTILITY_SPLIT',
            message: 'Utility tenantSharePercent must be an integer between 0 and 100.'
          });
          continue;
        }
        tenantSharePercent = parsedShare;
      } else if (responsibleParty === 'shared') {
        tenantSharePercent = 50;
      }

      if (responsibleParty === 'landlord' && tenantSharePercent !== 0) {
        errors.push({
          field: uPath + '.tenantSharePercent',
          code: 'INVALID_UTILITY_SPLIT',
          message: 'Landlord-paid utility "' + name + '" must have tenantSharePercent equal to 0.'
        });
      } else if (responsibleParty === 'tenant' && tenantSharePercent !== 100) {
        errors.push({
          field: uPath + '.tenantSharePercent',
          code: 'INVALID_UTILITY_SPLIT',
          message: 'Tenant-paid utility "' + name + '" must have tenantSharePercent equal to 100.'
        });
      } else if (responsibleParty === 'shared' && (tenantSharePercent <= 0 || tenantSharePercent >= 100)) {
        errors.push({
          field: uPath + '.tenantSharePercent',
          code: 'INVALID_UTILITY_SPLIT',
          message: 'Shared utility "' + name + '" must split cost between 1% and 99%.'
        });
      }

      normalizedUtilities.push({
        name: name,
        responsibleParty: responsibleParty,
        tenantSharePercent: tenantSharePercent,
        landlordSharePercent: 100 - tenantSharePercent
      });
    }
  }

  const rawAdditional = rawClauses.additionalTerms === undefined ? [] : rawClauses.additionalTerms;
  const normalizedAdditional = [];
  if (!Array.isArray(rawAdditional) || rawAdditional.length > 5) {
    errors.push({
      field: 'clauses.additionalTerms',
      code: 'INVALID_ADDITIONAL_TERMS',
      message: 'Additional terms must be an array of at most 5 custom clauses.'
    });
  } else {
    for (let i = 0; i < rawAdditional.length; i += 1) {
      const text = cleanText(rawAdditional[i]);
      if (text.length < 3 || text.length > 300) {
        errors.push({
          field: 'clauses.additionalTerms[' + i + ']',
          code: 'INVALID_ADDITIONAL_TERM',
          message: 'Each custom clause must be between 3 and 300 characters.'
        });
      } else {
        normalizedAdditional.push(text);
      }
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors: errors,
      warnings: warnings,
      normalized: null
    };
  }

  const normalized = {
    jurisdiction: activeProfile.code,
    jurisdictionName: activeProfile.name,
    statute: activeProfile.statute,
    currency: activeProfile.currency,
    landlords: landlords,
    tenants: tenants,
    property: {
      streetAddress: streetAddress,
      unit: unit,
      city: city,
      region: region,
      postalCode: postalCode,
      permittedUse: permittedUse,
      furnished: furnished,
      condoRulesApply: condoRulesApply,
      parkingSpaces: parkingSpaces,
      keySets: keySets
    },
    term: {
      type: termType,
      startDate: parsedStart.iso,
      endDate: parsedEnd ? parsedEnd.iso : null,
      signingDate: signingDateIso,
      durationDays: durationDays
    },
    financials: {
      monthlyRent: monthlyRent,
      monthlyRentWords: amountToWords(monthlyRent),
      paymentDueDay: paymentDueDay,
      paymentMethod: paymentMethod,
      securityDeposit: securityDeposit,
      keyDeposit: keyDeposit,
      petDeposit: petDeposit,
      maxAllowedSecurityDeposit: maxAllowedSecurityDeposit
    },
    clauses: {
      noticePeriodDays: noticePeriodDays,
      entryNoticeHours: entryNoticeHours,
      petsPolicy: petsPolicy,
      petsDetails: petsDetails,
      smokingPolicy: smokingPolicy,
      subletPolicy: subletPolicy,
      structuralRepairsResponsibility: structuralRepairsResponsibility,
      utilities: normalizedUtilities,
      additionalTerms: normalizedAdditional
    }
  };

  return {
    valid: true,
    errors: [],
    warnings: warnings,
    normalized: normalized
  };
}

module.exports = {
  cleanText,
  roundCents,
  parseMoney,
  parseStrictIsoDate,
  validateLeaseInput
};
