'use strict';

function formatOrdinal(day) {
  if (day >= 11 && day <= 13) {
    return day + 'th';
  }
  const mod = day % 10;
  if (mod === 1) {
    return day + 'st';
  }
  if (mod === 2) {
    return day + 'nd';
  }
  if (mod === 3) {
    return day + 'rd';
  }
  return day + 'th';
}

function formatPaymentMethod(method) {
  const labels = {
    'e-transfer': 'electronic funds transfer (Interac e-Transfer / ACH)',
    eft: 'direct bank transfer (EFT)',
    cheque: 'personal or certified cheque',
    'bank-draft': 'bank draft or money order'
  };
  return labels[method] || method;
}

function formatPartyList(parties) {
  return parties
    .map((party) => {
      const contact = party.phone ? party.email + ', tel. ' + party.phone : party.email;
      return party.fullName + ' (' + contact + ')';
    })
    .join('; ');
}

function formatPremisesAddress(property) {
  const prefix = property.unit ? property.unit + ', ' + property.streetAddress : property.streetAddress;
  return prefix + ', ' + property.city + ', ' + property.region + ' ' + property.postalCode;
}

function synthesizeClauses(normalized, warnings) {
  const warningCodes = new Set((warnings || []).map((w) => w.code));
  const currency = normalized.currency;
  const address = formatPremisesAddress(normalized.property);
  const clauses = [];

  clauses.push({
    number: 1,
    id: 'parties',
    title: 'Parties to the Agreement',
    statuteReference: normalized.statute,
    text:
      'This Residential Lease Agreement is entered into on ' +
      normalized.term.signingDate +
      ' between Landlord(s): ' +
      formatPartyList(normalized.landlords) +
      ' and Tenant(s): ' +
      formatPartyList(normalized.tenants) +
      '. All named Tenants are jointly and severally liable for the obligations set forth herein.'
  });

  clauses.push({
    number: 2,
    id: 'premises',
    title: 'Rental Premises and Permitted Use',
    statuteReference: normalized.statute,
    text:
      'The Landlord leases to the Tenant the ' +
      (normalized.property.furnished ? 'furnished' : 'unfurnished') +
      ' residential premises located at ' +
      address +
      (normalized.property.condoRulesApply
        ? ', subject to applicable condominium declaration, by-laws, and rules'
        : '') +
      '. The premises shall be occupied strictly for private residential living purposes.'
  });

  clauses.push({
    number: 3,
    id: 'term',
    title: 'Term of Tenancy',
    statuteReference: normalized.statute,
    text:
      normalized.term.type === 'fixed'
        ? 'The tenancy begins on ' +
          normalized.term.startDate +
          ' and continues for a fixed term ending on ' +
          normalized.term.endDate +
          ' (' +
          normalized.term.durationDays +
          ' days), after which renewal or continuation is governed by ' +
          normalized.statute +
          '.'
        : 'The tenancy begins on ' +
          normalized.term.startDate +
          (normalized.term.endDate ? ' with scheduled review date ' + normalized.term.endDate : '') +
          ' and runs on a periodic month-to-month basis until lawfully terminated in accordance with ' +
          normalized.statute +
          '.'
  });

  clauses.push({
    number: 4,
    id: 'rent',
    title: 'Rent and Payment Schedule',
    statuteReference: normalized.statute,
    text:
      'The Tenant agrees to pay lawful monthly rent of ' +
      currency +
      ' ' +
      normalized.financials.monthlyRent.toFixed(2) +
      ' (' +
      normalized.financials.monthlyRentWords +
      ' ' +
      currency +
      '), due on the ' +
      formatOrdinal(normalized.financials.paymentDueDay) +
      ' day of each calendar month via ' +
      formatPaymentMethod(normalized.financials.paymentMethod) +
      '. The Landlord shall provide rent receipts upon request at no charge.'
  });

  const depositParts = [
    'Security / last-month deposit: ' + currency + ' ' + normalized.financials.securityDeposit.toFixed(2) +
    ' (statutory ceiling: ' + currency + ' ' + normalized.financials.maxAllowedSecurityDeposit.toFixed(2) + ')',
    'Refundable key and fob deposit: ' + currency + ' ' + normalized.financials.keyDeposit.toFixed(2)
  ];
  if (normalized.financials.petDeposit > 0) {
    depositParts.push('Refundable pet deposit: ' + currency + ' ' + normalized.financials.petDeposit.toFixed(2));
  }

  clauses.push({
    number: 5,
    id: 'deposits',
    title: 'Deposits and Statutory Limits',
    statuteReference: normalized.statute,
    text:
      depositParts.join('; ') +
      '. All deposits are held and accounted for strictly within the statutory limits of ' +
      normalized.statute +
      ' and refundable upon lawful surrender of possession and keys.'
  });

  const utilitySummary = normalized.clauses.utilities
    .map((u) => {
      if (u.responsibleParty === 'landlord') {
        return u.name + ': 100% Landlord';
      }
      if (u.responsibleParty === 'tenant') {
        return u.name + ': 100% Tenant';
      }
      return u.name + ': Shared (' + u.tenantSharePercent + '% Tenant / ' + u.landlordSharePercent + '% Landlord)';
    })
    .join('; ');

  clauses.push({
    number: 6,
    id: 'utilities',
    title: 'Utilities and Municipal Services',
    statuteReference: normalized.statute,
    text:
      'Responsibility for utilities and services connected to the premises is allocated as follows: ' +
      utilitySummary +
      '.'
  });

  clauses.push({
    number: 7,
    id: 'parking-keys',
    title: 'Parking and Access Keys',
    statuteReference: normalized.statute,
    text:
      'The lease includes ' +
      normalized.property.parkingSpaces +
      ' designated residential parking space(s) and ' +
      normalized.property.keySets +
      ' complete set(s) of entry keys/access fobs delivered to the Tenant at commencement.'
  });

  let petsSentence = '';
  if (normalized.clauses.petsPolicy === 'permitted') {
    petsSentence = 'Domestic household pets are permitted on the premises.';
  } else if (normalized.clauses.petsPolicy === 'restricted') {
    petsSentence = 'Pets are permitted subject to reasonable house or condominium rules.';
  } else if (warningCodes.has('ONTARIO_NO_PET_CLAUSE_VOID')) {
    petsSentence =
      'Although the parties selected a no-pet preference, Section 14 of the Ontario Residential Tenancies Act, 2006 renders blanket no-pet restrictions void except where required by condominium declaration rules or statutory nuisance/allergy grounds.';
  } else {
    petsSentence = 'Pets are prohibited on the premises without prior written permission of the Landlord.';
  }
  if (normalized.clauses.petsDetails) {
    petsSentence += ' Additional pet terms: ' + normalized.clauses.petsDetails;
  }

  let smokingSentence = '';
  if (normalized.clauses.smokingPolicy === 'prohibited') {
    smokingSentence = 'Smoking and vaping of tobacco, cannabis, or any combustible substance are strictly prohibited anywhere inside the premises.';
  } else if (normalized.clauses.smokingPolicy === 'outdoor-only') {
    smokingSentence = 'Smoking is prohibited inside the dwelling unit and permitted only in designated outdoor areas compliant with municipal by-laws.';
  } else {
    smokingSentence = 'Smoking inside the unit is subject to municipal health and multi-unit common-area regulations.';
  }

  clauses.push({
    number: 8,
    id: 'conduct-pets-smoking',
    title: 'Pets and Smoking Policy',
    statuteReference: normalized.statute,
    text: petsSentence + ' ' + smokingSentence
  });

  let subletText = '';
  if (normalized.clauses.subletPolicy === 'written-consent') {
    subletText =
      'The Tenant may sublet or assign the premises only with the prior written consent of the Landlord, which consent shall not be arbitrarily or unreasonably withheld under ' +
      normalized.statute +
      '.';
  } else if (normalized.clauses.subletPolicy === 'permitted') {
    subletText =
      'The Tenant may sublet the premises upon providing advance written notice and subtenant contact particulars to the Landlord.';
  } else {
    subletText =
      'Subletting or assignment of the premises is prohibited during the periodic tenancy without an explicit written amendment signed by the Landlord.';
  }

  clauses.push({
    number: 9,
    id: 'subletting',
    title: 'Subletting and Assignment',
    statuteReference: normalized.statute,
    text: subletText
  });

  clauses.push({
    number: 10,
    id: 'maintenance-entry',
    title: 'Maintenance, Habitability, and Right of Entry',
    statuteReference: normalized.statute,
    text:
      'The Landlord shall maintain the residential premises, structural components, heating, plumbing, and supplied appliances in a good state of repair and fit for habitation. The Tenant is responsible for ordinary cleanliness and willful or negligent damage. Except in an emergency, the Landlord must give at least ' +
      normalized.clauses.entryNoticeHours +
      ' hours written notice stating the reason and lawful window before entering the unit.'
  });

  clauses.push({
    number: 11,
    id: 'termination-notice',
    title: 'Notice of Termination',
    statuteReference: normalized.statute,
    text:
      'Either party seeking to terminate the tenancy at the end of a term or rental period must deliver written notice at least ' +
      normalized.clauses.noticePeriodDays +
      ' days in advance, using the form and statutory grounds required by ' +
      normalized.statute +
      '.'
  });

  if (normalized.clauses.additionalTerms.length > 0) {
    clauses.push({
      number: 12,
      id: 'additional-terms',
      title: 'Additional Agreed Riders',
      statuteReference: normalized.statute,
      text:
        normalized.clauses.additionalTerms
          .map((item, idx) => '(' + (idx + 1) + ') ' + item)
          .join(' ') +
        ' Any rider that conflicts with mandatory provisions of ' +
        normalized.statute +
        ' is void to the extent of the conflict.'
    });
  }

  return clauses;
}

module.exports = {
  formatOrdinal,
  formatPremisesAddress,
  synthesizeClauses
};
