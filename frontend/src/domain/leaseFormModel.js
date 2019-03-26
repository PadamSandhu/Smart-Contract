const STEPS = [
  {
    index: 0,
    id: 'parties',
    title: 'Parties',
    heading: 'Contracting Landlords and Tenants'
  },
  {
    index: 1,
    id: 'property',
    title: 'Premises & Term',
    heading: 'Rental Premises, Jurisdiction, and Lease Dates'
  },
  {
    index: 2,
    id: 'financials',
    title: 'Rent & Deposits',
    heading: 'Monthly Rent and Statutory Deposit Caps'
  },
  {
    index: 3,
    id: 'clauses',
    title: 'Utilities & Rules',
    heading: 'Utilities, Notice Periods, and House Policies'
  },
  {
    index: 4,
    id: 'review',
    title: 'Verify & Finalize',
    heading: 'Clause Review and SHA-256 Agreement Verification'
  }
];

const JURISDICTION_RULES = {
  ON: {
    code: 'ON',
    name: 'Ontario',
    statute: 'Residential Tenancies Act, 2006',
    currency: 'CAD',
    maxSecurityMonths: 1.0,
    maxFurnishedSecurityMonths: 1.0,
    allowPetDeposit: false,
    maxPetMonths: 0,
    combinePetCap: false,
    maxKeyDeposit: 200,
    voidNoPetUnlessCondo: true,
    minNoticeDays: 60,
    minEntryHours: 24,
    forbidFixedSubletBan: true,
    postalRegex: /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/,
    postalExample: 'M5H 3T4'
  },
  BC: {
    code: 'BC',
    name: 'British Columbia',
    statute: 'Residential Tenancy Act (SBC 2002, c. 78)',
    currency: 'CAD',
    maxSecurityMonths: 0.5,
    maxFurnishedSecurityMonths: 0.5,
    allowPetDeposit: true,
    maxPetMonths: 0.5,
    combinePetCap: false,
    maxKeyDeposit: 150,
    voidNoPetUnlessCondo: false,
    minNoticeDays: 30,
    minEntryHours: 24,
    forbidFixedSubletBan: true,
    postalRegex: /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/,
    postalExample: 'V6B 1A1'
  },
  NY: {
    code: 'NY',
    name: 'New York',
    statute: 'NY GOL s. 7-108 & RPL s. 226-b',
    currency: 'USD',
    maxSecurityMonths: 1.0,
    maxFurnishedSecurityMonths: 1.0,
    allowPetDeposit: false,
    maxPetMonths: 0,
    combinePetCap: false,
    maxKeyDeposit: 150,
    voidNoPetUnlessCondo: false,
    minNoticeDays: 30,
    minEntryHours: 24,
    forbidFixedSubletBan: true,
    postalRegex: /^\d{5}(-\d{4})?$/,
    postalExample: '10001'
  },
  CA: {
    code: 'CA',
    name: 'California',
    statute: 'California Civil Code ss. 1941-1954',
    currency: 'USD',
    maxSecurityMonths: 2.0,
    maxFurnishedSecurityMonths: 3.0,
    allowPetDeposit: true,
    maxPetMonths: 0.5,
    combinePetCap: true,
    maxKeyDeposit: 200,
    voidNoPetUnlessCondo: false,
    minNoticeDays: 30,
    minEntryHours: 24,
    forbidFixedSubletBan: false,
    postalRegex: /^\d{5}(-\d{4})?$/,
    postalExample: '94105'
  },
  DEFAULT: {
    code: 'DEFAULT',
    name: 'General Residential Standard',
    statute: 'Uniform Residential Landlord and Tenant Baseline',
    currency: 'USD',
    maxSecurityMonths: 1.5,
    maxFurnishedSecurityMonths: 2.0,
    allowPetDeposit: true,
    maxPetMonths: 0.5,
    combinePetCap: false,
    maxKeyDeposit: 200,
    voidNoPetUnlessCondo: false,
    minNoticeDays: 30,
    minEntryHours: 24,
    forbidFixedSubletBan: false,
    postalRegex: /^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/,
    postalExample: '10001'
  }
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[0-9+(). -]{7,25}$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

function createInitialLeaseDraft() {
  return {
    jurisdiction: 'ON',
    landlords: [
      { fullName: '', email: '', phone: '' }
    ],
    tenants: [
      { fullName: '', email: '', phone: '' }
    ],
    property: {
      streetAddress: '',
      unit: '',
      city: '',
      region: 'Ontario',
      postalCode: '',
      permittedUse: 'residential',
      furnished: false,
      condoRulesApply: false,
      parkingSpaces: '1',
      keySets: '2'
    },
    term: {
      type: 'fixed',
      startDate: '2019-09-01',
      endDate: '2020-08-31',
      signingDate: '2019-07-21'
    },
    financials: {
      monthlyRent: '1800',
      paymentDueDay: '1',
      paymentMethod: 'e-transfer',
      securityDeposit: '1800',
      keyDeposit: '100',
      petDeposit: '0'
    },
    clauses: {
      noticePeriodDays: '60',
      entryNoticeHours: '24',
      petsPolicy: 'permitted',
      petsDetails: '',
      smokingPolicy: 'prohibited',
      subletPolicy: 'written-consent',
      utilities: [
        { name: 'Electricity', responsibleParty: 'tenant', tenantSharePercent: '100' },
        { name: 'Heat / Gas', responsibleParty: 'landlord', tenantSharePercent: '0' },
        { name: 'Water & Sewage', responsibleParty: 'landlord', tenantSharePercent: '0' },
        { name: 'Internet', responsibleParty: 'tenant', tenantSharePercent: '100' }
      ],
      additionalTermsText: ''
    }
  };
}

function createSampleLeaseDraft() {
  return {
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
      parkingSpaces: '1',
      keySets: '2'
    },
    term: {
      type: 'fixed',
      startDate: '2019-09-01',
      endDate: '2020-08-31',
      signingDate: '2019-07-21'
    },
    financials: {
      monthlyRent: '2200',
      paymentDueDay: '1',
      paymentMethod: 'e-transfer',
      securityDeposit: '2200',
      keyDeposit: '120',
      petDeposit: '0'
    },
    clauses: {
      noticePeriodDays: '60',
      entryNoticeHours: '24',
      petsPolicy: 'permitted',
      petsDetails: 'Up to two indoor household pets.',
      smokingPolicy: 'prohibited',
      subletPolicy: 'written-consent',
      utilities: [
        { name: 'Electricity', responsibleParty: 'tenant', tenantSharePercent: '100' },
        { name: 'Heat / Gas', responsibleParty: 'landlord', tenantSharePercent: '0' },
        { name: 'Water & Sewage', responsibleParty: 'landlord', tenantSharePercent: '0' },
        { name: 'Internet', responsibleParty: 'tenant', tenantSharePercent: '100' }
      ],
      additionalTermsText: 'Tenant shall maintain tenant liability insurance during the tenancy.'
    }
  };
}

function parseIsoDate(str) {
  if (typeof str !== 'string') {
    return null;
  }
  const match = ISO_DATE_REGEX.exec(str.trim());
  if (!match) {
    return null;
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return Math.floor(dt.getTime() / 86400000);
}

function parseCurrencyValue(val) {
  if (val === '' || val === null || val === undefined) {
    return null;
  }
  const num = Number(String(val).trim());
  if (!Number.isFinite(num)) {
    return null;
  }
  if (Math.abs(num * 100 - Math.round(num * 100)) > 1e-6) {
    return null;
  }
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

function computeStatutoryCaps(draft) {
  const rule = JURISDICTION_RULES[draft.jurisdiction] || JURISDICTION_RULES.DEFAULT;
  const rent = parseCurrencyValue(draft.financials.monthlyRent) || 0;
  const secMultiplier = draft.property.furnished ? rule.maxFurnishedSecurityMonths : rule.maxSecurityMonths;
  const maxSecurityDeposit = Math.round((rent * secMultiplier + Number.EPSILON) * 100) / 100;
  const maxPetDeposit = rule.allowPetDeposit
    ? Math.round((rent * rule.maxPetMonths + Number.EPSILON) * 100) / 100
    : 0;

  return {
    rule: rule,
    maxSecurityMonths: secMultiplier,
    maxSecurityDeposit: maxSecurityDeposit,
    maxPetDeposit: maxPetDeposit,
    maxKeyDeposit: rule.maxKeyDeposit
  };
}

function validateStep(draft, stepIndex) {
  const fieldErrors = {};
  const warnings = [];
  const caps = computeStatutoryCaps(draft);
  const rule = caps.rule;

  if (stepIndex === 0) {
    const landlordEmails = new Set();
    const landlordNames = new Set();

    draft.landlords.forEach((party, idx) => {
      const name = String(party.fullName || '').trim();
      const email = String(party.email || '').trim().toLowerCase();
      const phone = String(party.phone || '').trim();

      if (name.length < 2) {
        fieldErrors['landlords.' + idx + '.fullName'] = 'Enter the landlord full legal name (at least 2 characters).';
      } else {
        landlordNames.add(name.toLowerCase());
      }

      if (!EMAIL_REGEX.test(email)) {
        fieldErrors['landlords.' + idx + '.email'] = 'Enter a valid notice email address (example: name@domain.com).';
      } else if (landlordEmails.has(email)) {
        fieldErrors['landlords.' + idx + '.email'] = 'Each landlord entry must use a distinct email address.';
      } else {
        landlordEmails.add(email);
      }

      if (phone && !PHONE_REGEX.test(phone)) {
        fieldErrors['landlords.' + idx + '.phone'] = 'Enter a 7 to 25 character telephone number.';
      }
    });

    const tenantEmails = new Set();
    draft.tenants.forEach((party, idx) => {
      const name = String(party.fullName || '').trim();
      const email = String(party.email || '').trim().toLowerCase();
      const phone = String(party.phone || '').trim();

      if (name.length < 2) {
        fieldErrors['tenants.' + idx + '.fullName'] = 'Enter the tenant full legal name (at least 2 characters).';
      } else if (landlordNames.has(name.toLowerCase())) {
        fieldErrors['tenants.' + idx + '.fullName'] = 'A tenant cannot match a named landlord on the same lease.';
      }

      if (!EMAIL_REGEX.test(email)) {
        fieldErrors['tenants.' + idx + '.email'] = 'Enter a valid notice email address (example: name@domain.com).';
      } else if (tenantEmails.has(email)) {
        fieldErrors['tenants.' + idx + '.email'] = 'Each tenant entry must use a distinct email address.';
      } else if (landlordEmails.has(email)) {
        fieldErrors['tenants.' + idx + '.email'] = 'Tenant email cannot duplicate a landlord email address.';
      } else {
        tenantEmails.add(email);
      }

      if (phone && !PHONE_REGEX.test(phone)) {
        fieldErrors['tenants.' + idx + '.phone'] = 'Enter a 7 to 25 character telephone number.';
      }
    });
  }

  if (stepIndex === 1) {
    if (String(draft.property.streetAddress || '').trim().length < 3) {
      fieldErrors['property.streetAddress'] = 'Enter a street address of at least 3 characters.';
    }
    if (String(draft.property.city || '').trim().length < 2) {
      fieldErrors['property.city'] = 'Enter a valid city or municipality name.';
    }
    if (String(draft.property.region || '').trim().length < 2) {
      fieldErrors['property.region'] = 'Enter the province or state name.';
    }
    const postal = String(draft.property.postalCode || '').trim().toUpperCase();
    if (!rule.postalRegex.test(postal)) {
      fieldErrors['property.postalCode'] = 'Enter a valid ' + rule.name + ' postal/ZIP code (example: ' + rule.postalExample + ').';
    }
    if (draft.property.permittedUse !== 'residential') {
      fieldErrors['property.permittedUse'] = 'Statutory residential leases require residential permitted use.';
    }

    const parking = Number(draft.property.parkingSpaces);
    if (!Number.isInteger(parking) || parking < 0 || parking > 10) {
      fieldErrors['property.parkingSpaces'] = 'Parking spaces must be a whole number from 0 to 10.';
    }

    const keys = Number(draft.property.keySets);
    if (!Number.isInteger(keys) || keys < 1 || keys > 20) {
      fieldErrors['property.keySets'] = 'Key sets must be a whole number from 1 to 20.';
    }

    const startDays = parseIsoDate(draft.term.startDate);
    if (startDays === null) {
      fieldErrors['term.startDate'] = 'Enter a valid start date in YYYY-MM-DD format.';
    }

    const hasEnd = String(draft.term.endDate || '').trim() !== '';
    if (draft.term.type === 'fixed' || hasEnd) {
      const endDays = parseIsoDate(draft.term.endDate);
      if (endDays === null) {
        fieldErrors['term.endDate'] = 'Enter a valid end date in YYYY-MM-DD format.';
      } else if (startDays !== null && endDays <= startDays) {
        fieldErrors['term.endDate'] = 'Lease end date must be strictly after the start date.';
      } else if (startDays !== null && endDays - startDays > 3653) {
        fieldErrors['term.endDate'] = 'Fixed residential lease duration cannot exceed 10 years.';
      }
    }

    const signingStr = String(draft.term.signingDate || '').trim();
    if (signingStr !== '') {
      const signDays = parseIsoDate(signingStr);
      const endDays = parseIsoDate(draft.term.endDate);
      if (signDays === null) {
        fieldErrors['term.signingDate'] = 'Enter a valid signing date in YYYY-MM-DD format.';
      } else if (endDays !== null && signDays > endDays) {
        fieldErrors['term.signingDate'] = 'Signing date cannot fall after the lease end date.';
      }
    }
  }

  if (stepIndex === 2) {
    const rent = parseCurrencyValue(draft.financials.monthlyRent);
    if (rent === null || rent <= 0 || rent > 100000) {
      fieldErrors['financials.monthlyRent'] = 'Enter a monthly rent between 0.01 and 100,000.00.';
    }

    const dueDay = Number(draft.financials.paymentDueDay);
    if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 28) {
      fieldErrors['financials.paymentDueDay'] = 'Choose a rent due day between 1 and 28.';
    }

    const sec = parseCurrencyValue(draft.financials.securityDeposit);
    if (sec === null || sec < 0) {
      fieldErrors['financials.securityDeposit'] = 'Enter a non-negative security deposit amount.';
    } else if (rent !== null && rent > 0 && sec > caps.maxSecurityDeposit) {
      fieldErrors['financials.securityDeposit'] =
        rule.name + ' caps security deposits at ' + caps.maxSecurityMonths + 'x monthly rent (' + rule.currency + ' ' + caps.maxSecurityDeposit.toFixed(2) + ').';
    }

    const keyDep = parseCurrencyValue(draft.financials.keyDeposit);
    if (keyDep === null || keyDep < 0) {
      fieldErrors['financials.keyDeposit'] = 'Enter a non-negative key deposit amount.';
    } else if (keyDep > caps.maxKeyDeposit) {
      fieldErrors['financials.keyDeposit'] =
        'Key deposit cannot exceed ' + rule.currency + ' ' + caps.maxKeyDeposit.toFixed(2) + ' in ' + rule.name + '.';
    }

    const petDep = parseCurrencyValue(draft.financials.petDeposit);
    if (petDep === null || petDep < 0) {
      fieldErrors['financials.petDeposit'] = 'Enter a non-negative pet deposit amount.';
    } else if (petDep > 0) {
      if (!rule.allowPetDeposit) {
        fieldErrors['financials.petDeposit'] = 'Separate pet deposits are prohibited in ' + rule.name + '.';
      } else if (draft.clauses.petsPolicy === 'prohibited') {
        fieldErrors['financials.petDeposit'] = 'Set pet deposit to 0 when pets are prohibited.';
      } else if (rent !== null && rent > 0 && petDep > caps.maxPetDeposit) {
        fieldErrors['financials.petDeposit'] =
          rule.name + ' caps pet deposits at ' + rule.currency + ' ' + caps.maxPetDeposit.toFixed(2) + '.';
      } else if (
        rule.combinePetCap &&
        sec !== null &&
        Math.round((sec + petDep) * 100) / 100 > caps.maxSecurityDeposit
      ) {
        fieldErrors['financials.petDeposit'] =
          'Combined security and pet deposits cannot exceed ' + rule.currency + ' ' + caps.maxSecurityDeposit.toFixed(2) + ' in ' + rule.name + '.';
      }
    }
  }

  if (stepIndex === 3) {
    const noticeDays = Number(draft.clauses.noticePeriodDays);
    if (!Number.isInteger(noticeDays) || noticeDays < rule.minNoticeDays || noticeDays > 365) {
      fieldErrors['clauses.noticePeriodDays'] =
        rule.name + ' requires a termination notice period between ' + rule.minNoticeDays + ' and 365 days.';
    }

    const entryHours = Number(draft.clauses.entryNoticeHours);
    if (!Number.isInteger(entryHours) || entryHours < rule.minEntryHours || entryHours > 168) {
      fieldErrors['clauses.entryNoticeHours'] =
        rule.name + ' requires between ' + rule.minEntryHours + ' and 168 hours written notice before entry.';
    }

    if (
      draft.clauses.subletPolicy === 'prohibited' &&
      draft.term.type === 'fixed' &&
      rule.forbidFixedSubletBan
    ) {
      fieldErrors['clauses.subletPolicy'] =
        rule.name + ' prohibits blanket sublet bans on fixed-term leases; select written landlord consent.';
    }

    if (
      draft.clauses.petsPolicy === 'prohibited' &&
      rule.voidNoPetUnlessCondo &&
      !draft.property.condoRulesApply
    ) {
      warnings.push(
        'Ontario RTA s. 14 voids blanket no-pet restrictions outside condominium rules; statutory override wording will be included.'
      );
    }

    const seenUtilities = new Set();
    draft.clauses.utilities.forEach((u, idx) => {
      const name = String(u.name || '').trim();
      if (name.length < 2) {
        fieldErrors['clauses.utilities.' + idx + '.name'] = 'Enter a utility name.';
      } else if (seenUtilities.has(name.toLowerCase())) {
        fieldErrors['clauses.utilities.' + idx + '.name'] = 'Duplicate utility "' + name + '".';
      } else {
        seenUtilities.add(name.toLowerCase());
      }

      const share = Number(u.tenantSharePercent);
      if (u.responsibleParty === 'shared' && (!Number.isInteger(share) || share < 1 || share > 99)) {
        fieldErrors['clauses.utilities.' + idx + '.tenantSharePercent'] = 'Shared utility tenant percentage must be 1 to 99.';
      }
    });
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors: fieldErrors,
    warnings: warnings
  };
}

function validateAllSteps(draft) {
  const mergedErrors = {};
  const mergedWarnings = [];
  for (let i = 0; i < 4; i += 1) {
    const res = validateStep(draft, i);
    Object.keys(res.fieldErrors).forEach((k) => {
      mergedErrors[k] = res.fieldErrors[k];
    });
    res.warnings.forEach((w) => {
      if (mergedWarnings.indexOf(w) === -1) {
        mergedWarnings.push(w);
      }
    });
  }
  return {
    valid: Object.keys(mergedErrors).length === 0,
    fieldErrors: mergedErrors,
    warnings: mergedWarnings
  };
}

function toApiPayload(draft) {
  const additionalLines = String(draft.clauses.additionalTermsText || '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return {
    jurisdiction: draft.jurisdiction,
    landlords: draft.landlords.map((p) => ({
      fullName: String(p.fullName || '').trim(),
      email: String(p.email || '').trim(),
      phone: String(p.phone || '').trim()
    })),
    tenants: draft.tenants.map((p) => ({
      fullName: String(p.fullName || '').trim(),
      email: String(p.email || '').trim(),
      phone: String(p.phone || '').trim()
    })),
    property: {
      streetAddress: String(draft.property.streetAddress || '').trim(),
      unit: String(draft.property.unit || '').trim(),
      city: String(draft.property.city || '').trim(),
      region: String(draft.property.region || '').trim(),
      postalCode: String(draft.property.postalCode || '').trim().toUpperCase(),
      permittedUse: draft.property.permittedUse,
      furnished: Boolean(draft.property.furnished),
      condoRulesApply: Boolean(draft.property.condoRulesApply),
      parkingSpaces: Number(draft.property.parkingSpaces),
      keySets: Number(draft.property.keySets)
    },
    term: {
      type: draft.term.type,
      startDate: String(draft.term.startDate || '').trim(),
      endDate: draft.term.type === 'fixed' || String(draft.term.endDate || '').trim() !== ''
        ? String(draft.term.endDate || '').trim()
        : null,
      signingDate: String(draft.term.signingDate || '').trim()
    },
    financials: {
      monthlyRent: Number(draft.financials.monthlyRent),
      paymentDueDay: Number(draft.financials.paymentDueDay),
      paymentMethod: draft.financials.paymentMethod,
      securityDeposit: Number(draft.financials.securityDeposit || 0),
      keyDeposit: Number(draft.financials.keyDeposit || 0),
      petDeposit: Number(draft.financials.petDeposit || 0)
    },
    clauses: {
      noticePeriodDays: Number(draft.clauses.noticePeriodDays),
      entryNoticeHours: Number(draft.clauses.entryNoticeHours),
      petsPolicy: draft.clauses.petsPolicy,
      petsDetails: String(draft.clauses.petsDetails || '').trim(),
      smokingPolicy: draft.clauses.smokingPolicy,
      subletPolicy: draft.clauses.subletPolicy,
      structuralRepairsResponsibility: 'landlord',
      utilities: draft.clauses.utilities.map((u) => {
        let share = Number(u.tenantSharePercent);
        if (u.responsibleParty === 'landlord') {
          share = 0;
        } else if (u.responsibleParty === 'tenant') {
          share = 100;
        }
        return {
          name: String(u.name || '').trim(),
          responsibleParty: u.responsibleParty,
          tenantSharePercent: share
        };
      }),
      additionalTerms: additionalLines
    }
  };
}

function buildLiveClausePreview(draft) {
  const caps = computeStatutoryCaps(draft);
  const rule = caps.rule;
  const landlordLabel = draft.landlords
    .map((l) => String(l.fullName || '').trim())
    .filter(Boolean)
    .join(', ') || '[Landlord Name]';
  const tenantLabel = draft.tenants
    .map((t) => String(t.fullName || '').trim())
    .filter(Boolean)
    .join(', ') || '[Tenant Name]';

  const addrParts = [
    String(draft.property.unit || '').trim(),
    String(draft.property.streetAddress || '').trim() || '[Street Address]',
    String(draft.property.city || '').trim() || '[City]',
    String(draft.property.postalCode || '').trim().toUpperCase()
  ].filter(Boolean);

  const rentVal = parseCurrencyValue(draft.financials.monthlyRent);
  const rentDisplay = rentVal !== null ? rule.currency + ' ' + rentVal.toFixed(2) : '[Invalid Rent]';

  const secVal = parseCurrencyValue(draft.financials.securityDeposit);
  const secDisplay = secVal !== null ? rule.currency + ' ' + secVal.toFixed(2) : '0.00';

  return [
    {
      title: '1. Parties & Jurisdiction',
      body: 'Landlord: ' + landlordLabel + ' | Tenant: ' + tenantLabel + ' (' + rule.name + ' — ' + rule.statute + ').'
    },
    {
      title: '2. Premises & Term',
      body:
        addrParts.join(', ') +
        ' | ' +
        (draft.term.type === 'fixed'
          ? 'Fixed term ' + (draft.term.startDate || '?') + ' to ' + (draft.term.endDate || '?')
          : 'Month-to-month from ' + (draft.term.startDate || '?')) +
        '.'
    },
    {
      title: '3. Rent & Statutory Deposits',
      body:
        'Rent: ' +
        rentDisplay +
        '/month (due day ' +
        draft.financials.paymentDueDay +
        '). Security deposit: ' +
        secDisplay +
        ' (cap: ' +
        rule.currency +
        ' ' +
        caps.maxSecurityDeposit.toFixed(2) +
        ').'
    },
    {
      title: '4. Policies & Notice',
      body:
        'Notice: ' +
        draft.clauses.noticePeriodDays +
        ' days termination / ' +
        draft.clauses.entryNoticeHours +
        'h entry. Pets: ' +
        draft.clauses.petsPolicy +
        ', Smoking: ' +
        draft.clauses.smokingPolicy +
        ', Sublet: ' +
        draft.clauses.subletPolicy +
        '.'
    }
  ];
}

export {
  STEPS,
  JURISDICTION_RULES,
  createInitialLeaseDraft,
  createSampleLeaseDraft,
  computeStatutoryCaps,
  validateStep,
  validateAllSteps,
  toApiPayload,
  buildLiveClausePreview
};
