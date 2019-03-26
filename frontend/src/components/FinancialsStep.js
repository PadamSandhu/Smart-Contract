import React from 'react';
import { computeStatutoryCaps } from '../domain/leaseFormModel';

function FinancialsStep(props) {
  const {
    draft,
    touched,
    errors,
    onChangeFinancials,
    onBlurField,
    onBack,
    onSubmitStep
  } = props;

  const caps = computeStatutoryCaps(draft);
  const rule = caps.rule;

  function fieldError(path) {
    return touched[path] ? errors[path] : null;
  }

  const rentError = fieldError('financials.monthlyRent');
  const dueError = fieldError('financials.paymentDueDay');
  const secError = fieldError('financials.securityDeposit');
  const keyError = fieldError('financials.keyDeposit');
  const petError = fieldError('financials.petDeposit');

  return (
    <form onSubmit={onSubmitStep} noValidate>
      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Rent Payment Schedule ({rule.currency})</legend>
        <div className="field-grid">
          <div className="field">
            <label htmlFor="fin-rent">
              Monthly rent ({rule.currency}) <span aria-hidden="true">*</span>
            </label>
            <input
              id="fin-rent"
              name="monthlyRent"
              type="text"
              inputMode="decimal"
              required
              value={draft.financials.monthlyRent}
              className={rentError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={rentError ? 'true' : 'false'}
              aria-describedby={rentError ? 'fin-rent-error' : undefined}
              onChange={(e) => onChangeFinancials('monthlyRent', e.target.value)}
              onBlur={() => onBlurField('financials.monthlyRent')}
            />
            {rentError ? (
              <p id="fin-rent-error" className="error-text">Error: {rentError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="fin-due-day">
              Due day of month (1 to 28) <span aria-hidden="true">*</span>
            </label>
            <input
              id="fin-due-day"
              name="paymentDueDay"
              type="text"
              inputMode="numeric"
              required
              value={draft.financials.paymentDueDay}
              className={dueError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={dueError ? 'true' : 'false'}
              aria-describedby={dueError ? 'fin-due-error' : undefined}
              onChange={(e) => onChangeFinancials('paymentDueDay', e.target.value)}
              onBlur={() => onBlurField('financials.paymentDueDay')}
            />
            {dueError ? (
              <p id="fin-due-error" className="error-text">Error: {dueError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="fin-method">Payment method</label>
            <select
              id="fin-method"
              name="paymentMethod"
              value={draft.financials.paymentMethod}
              className="field-input"
              aria-invalid="false"
              onChange={(e) => onChangeFinancials('paymentMethod', e.target.value)}
            >
              <option value="e-transfer">Electronic funds transfer (e-Transfer / ACH)</option>
              <option value="eft">Direct bank transfer (EFT)</option>
              <option value="cheque">Personal or certified cheque</option>
              <option value="bank-draft">Bank draft or money order</option>
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Deposits &amp; Statutory Caps ({rule.name})</legend>
        <div className="field-grid">
          <div className="field">
            <label htmlFor="fin-security">
              Security / last-month deposit ({rule.currency})
            </label>
            <span id="fin-security-hint" className="field-hint">
              Maximum allowed ({caps.maxSecurityMonths}x rent): {rule.currency} {caps.maxSecurityDeposit.toFixed(2)}
            </span>
            <input
              id="fin-security"
              name="securityDeposit"
              type="text"
              inputMode="decimal"
              value={draft.financials.securityDeposit}
              className={secError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={secError ? 'true' : 'false'}
              aria-describedby={secError ? 'fin-security-hint fin-security-error' : 'fin-security-hint'}
              onChange={(e) => onChangeFinancials('securityDeposit', e.target.value)}
              onBlur={() => onBlurField('financials.securityDeposit')}
            />
            {secError ? (
              <p id="fin-security-error" className="error-text">Error: {secError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="fin-key">
              Refundable key / fob deposit ({rule.currency})
            </label>
            <span id="fin-key-hint" className="field-hint">
              Replacement cost ceiling: {rule.currency} {caps.maxKeyDeposit.toFixed(2)}
            </span>
            <input
              id="fin-key"
              name="keyDeposit"
              type="text"
              inputMode="decimal"
              value={draft.financials.keyDeposit}
              className={keyError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={keyError ? 'true' : 'false'}
              aria-describedby={keyError ? 'fin-key-hint fin-key-error' : 'fin-key-hint'}
              onChange={(e) => onChangeFinancials('keyDeposit', e.target.value)}
              onBlur={() => onBlurField('financials.keyDeposit')}
            />
            {keyError ? (
              <p id="fin-key-error" className="error-text">Error: {keyError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="fin-pet">
              Pet deposit ({rule.currency})
            </label>
            <span id="fin-pet-hint" className="field-hint">
              {rule.allowPetDeposit
                ? 'Maximum allowed: ' + rule.currency + ' ' + caps.maxPetDeposit.toFixed(2)
                : 'Prohibited in ' + rule.name + ' (must be 0)'}
            </span>
            <input
              id="fin-pet"
              name="petDeposit"
              type="text"
              inputMode="decimal"
              value={draft.financials.petDeposit}
              className={petError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={petError ? 'true' : 'false'}
              aria-describedby={petError ? 'fin-pet-hint fin-pet-error' : 'fin-pet-hint'}
              onChange={(e) => onChangeFinancials('petDeposit', e.target.value)}
              onBlur={() => onBlurField('financials.petDeposit')}
            />
            {petError ? (
              <p id="fin-pet-error" className="error-text">Error: {petError}</p>
            ) : null}
          </div>
        </div>
      </fieldset>

      <div className="step-actions">
        <button type="button" className="btn-secondary" onClick={onBack}>
          Back to Premises &amp; Term
        </button>
        <button type="submit" className="btn-primary">
          Continue to Utilities &amp; Rules
        </button>
      </div>
    </form>
  );
}

export default FinancialsStep;
