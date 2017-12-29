'use strict';

const ONES = [
  'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'
];

const TENS = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
];

function convertHundreds(num) {
  const parts = [];
  const hundreds = Math.floor(num / 100);
  const remainder = num % 100;

  if (hundreds > 0) {
    parts.push(ONES[hundreds] + ' Hundred');
  }

  if (remainder > 0) {
    if (remainder < 20) {
      parts.push(ONES[remainder]);
    } else {
      const ten = Math.floor(remainder / 10);
      const unit = remainder % 10;
      parts.push(unit > 0 ? TENS[ten] + '-' + ONES[unit] : TENS[ten]);
    }
  }

  return parts.join(' ');
}

function integerToWords(num) {
  if (num === 0) {
    return 'Zero';
  }

  const scales = [
    { value: 1000000, label: 'Million' },
    { value: 1000, label: 'Thousand' },
    { value: 1, label: '' }
  ];

  const chunks = [];
  let remaining = num;

  for (let i = 0; i < scales.length; i += 1) {
    const scale = scales[i];
    if (remaining >= scale.value) {
      const count = Math.floor(remaining / scale.value);
      remaining %= scale.value;
      const chunkWords = convertHundreds(count);
      chunks.push(scale.label ? chunkWords + ' ' + scale.label : chunkWords);
    }
  }

  return chunks.join(' ');
}

function amountToWords(amount) {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0 || amount > 999999999.99) {
    throw new RangeError('Amount must be a finite number between 0 and 999999999.99');
  }

  const totalCents = Math.round((amount + Number.EPSILON) * 100);
  const dollars = Math.floor(totalCents / 100);
  const cents = totalCents % 100;

  const dollarUnit = dollars === 1 ? 'Dollar' : 'Dollars';
  const centUnit = cents === 1 ? 'Cent' : 'Cents';

  return integerToWords(dollars) + ' ' + dollarUnit + ' and ' + integerToWords(cents) + ' ' + centUnit;
}

module.exports = {
  integerToWords,
  amountToWords
};
