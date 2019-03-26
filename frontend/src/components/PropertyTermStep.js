import React from 'react';
import { JURISDICTION_RULES } from '../domain/leaseFormModel';

function PropertyTermStep(props) {
  const {
    draft,
    touched,
    errors,
    onChangeJurisdiction,
    onChangeProperty,
    onChangeTerm,
    onBlurField,
    onBack,
    onSubmitStep
  } = props;

  const rule = JURISDICTION_RULES[draft.jurisdiction] || JURISDICTION_RULES.DEFAULT;

  function fieldError(path) {
    return touched[path] ? errors[path] : null;
  }

  const streetError = fieldError('property.streetAddress');
  const cityError = fieldError('property.city');
  const regionError = fieldError('property.region');
  const postalError = fieldError('property.postalCode');
  const parkingError = fieldError('property.parkingSpaces');
  const keysError = fieldError('property.keySets');
  const startError = fieldError('term.startDate');
  const endError = fieldError('term.endDate');
  const signingError = fieldError('term.signingDate');

  return (
    <form onSubmit={onSubmitStep} noValidate>
      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Governing Statutory Jurisdiction</legend>
        <div className="field">
          <label htmlFor="lease-jurisdiction">
            Jurisdiction rule profile <span aria-hidden="true">*</span>
          </label>
          <span id="jurisdiction-hint" className="field-hint">
            Applies statutory deposit caps, minimum notice periods, and mandatory clause disclosures ({rule.statute}).
          </span>
          <select
            id="lease-jurisdiction"
            name="jurisdiction"
            value={draft.jurisdiction}
            className="field-input"
            aria-invalid="false"
            aria-describedby="jurisdiction-hint"
            onChange={(e) => onChangeJurisdiction(e.target.value)}
          >
            <option value="ON">Ontario (RTA 2006)</option>
            <option value="BC">British Columbia (RTA)</option>
            <option value="NY">New York (GOL s. 7-108)</option>
            <option value="CA">California (Civil Code s. 1950.5)</option>
            <option value="DEFAULT">General Residential Standard</option>
          </select>
        </div>
      </fieldset>

      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Rental Premises Address</legend>
        <div className="field-grid">
          <div className="field">
            <label htmlFor="prop-street">
              Street address <span aria-hidden="true">*</span>
            </label>
            <input
              id="prop-street"
              name="streetAddress"
              type="text"
              autoComplete="address-line1"
              required
              value={draft.property.streetAddress}
              className={streetError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={streetError ? 'true' : 'false'}
              aria-describedby={streetError ? 'prop-street-error' : undefined}
              onChange={(e) => onChangeProperty('streetAddress', e.target.value)}
              onBlur={() => onBlurField('property.streetAddress')}
            />
            {streetError ? (
              <p id="prop-street-error" className="error-text">Error: {streetError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="prop-unit">Unit / suite (optional)</label>
            <input
              id="prop-unit"
              name="unit"
              type="text"
              autoComplete="address-line2"
              value={draft.property.unit}
              className="field-input"
              aria-invalid="false"
              onChange={(e) => onChangeProperty('unit', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="prop-city">
              City <span aria-hidden="true">*</span>
            </label>
            <input
              id="prop-city"
              name="city"
              type="text"
              autoComplete="address-level2"
              required
              value={draft.property.city}
              className={cityError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={cityError ? 'true' : 'false'}
              aria-describedby={cityError ? 'prop-city-error' : undefined}
              onChange={(e) => onChangeProperty('city', e.target.value)}
              onBlur={() => onBlurField('property.city')}
            />
            {cityError ? (
              <p id="prop-city-error" className="error-text">Error: {cityError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="prop-region">
              Province / state <span aria-hidden="true">*</span>
            </label>
            <input
              id="prop-region"
              name="region"
              type="text"
              autoComplete="address-level1"
              required
              value={draft.property.region}
              className={regionError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={regionError ? 'true' : 'false'}
              aria-describedby={regionError ? 'prop-region-error' : undefined}
              onChange={(e) => onChangeProperty('region', e.target.value)}
              onBlur={() => onBlurField('property.region')}
            />
            {regionError ? (
              <p id="prop-region-error" className="error-text">Error: {regionError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="prop-postal">
              Postal or ZIP code <span aria-hidden="true">*</span>
            </label>
            <span id="prop-postal-hint" className="field-hint">
              Expected format for {rule.name}: {rule.postalExample}
            </span>
            <input
              id="prop-postal"
              name="postalCode"
              type="text"
              autoComplete="postal-code"
              autoCorrect="off"
              autoCapitalize="characters"
              required
              value={draft.property.postalCode}
              className={postalError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={postalError ? 'true' : 'false'}
              aria-describedby={postalError ? 'prop-postal-hint prop-postal-error' : 'prop-postal-hint'}
              onChange={(e) => onChangeProperty('postalCode', e.target.value)}
              onBlur={() => onBlurField('property.postalCode')}
            />
            {postalError ? (
              <p id="prop-postal-error" className="error-text">Error: {postalError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="prop-parking">Parking spaces (0 to 10)</label>
            <input
              id="prop-parking"
              name="parkingSpaces"
              type="text"
              inputMode="numeric"
              value={draft.property.parkingSpaces}
              className={parkingError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={parkingError ? 'true' : 'false'}
              aria-describedby={parkingError ? 'prop-parking-error' : undefined}
              onChange={(e) => onChangeProperty('parkingSpaces', e.target.value)}
              onBlur={() => onBlurField('property.parkingSpaces')}
            />
            {parkingError ? (
              <p id="prop-parking-error" className="error-text">Error: {parkingError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="prop-keys">Access key sets (1 to 20)</label>
            <input
              id="prop-keys"
              name="keySets"
              type="text"
              inputMode="numeric"
              value={draft.property.keySets}
              className={keysError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={keysError ? 'true' : 'false'}
              aria-describedby={keysError ? 'prop-keys-error' : undefined}
              onChange={(e) => onChangeProperty('keySets', e.target.value)}
              onBlur={() => onBlurField('property.keySets')}
            />
            {keysError ? (
              <p id="prop-keys-error" className="error-text">Error: {keysError}</p>
            ) : null}
          </div>
        </div>

        <div className="checkbox-group">
          <div className="choice-row">
            <input
              id="prop-furnished"
              name="furnished"
              type="checkbox"
              checked={Boolean(draft.property.furnished)}
              onChange={(e) => onChangeProperty('furnished', e.target.checked)}
            />
            <label htmlFor="prop-furnished">Premises are leased furnished</label>
          </div>
          <div className="choice-row">
            <input
              id="prop-condo"
              name="condoRulesApply"
              type="checkbox"
              checked={Boolean(draft.property.condoRulesApply)}
              onChange={(e) => onChangeProperty('condoRulesApply', e.target.checked)}
            />
            <label htmlFor="prop-condo">Subject to registered condominium declaration and by-laws</label>
          </div>
        </div>
      </fieldset>

      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Tenancy Term Structure</legend>
        <div className="radio-stack">
          <div className="choice-row">
            <input
              id="term-fixed"
              name="termType"
              type="radio"
              value="fixed"
              checked={draft.term.type === 'fixed'}
              onChange={() => onChangeTerm('type', 'fixed')}
            />
            <label htmlFor="term-fixed">Fixed-term lease (requires end date strictly after start date)</label>
          </div>
          <div className="choice-row">
            <input
              id="term-periodic"
              name="termType"
              type="radio"
              value="month-to-month"
              checked={draft.term.type === 'month-to-month'}
              onChange={() => onChangeTerm('type', 'month-to-month')}
            />
            <label htmlFor="term-periodic">Periodic month-to-month tenancy</label>
          </div>
        </div>

        <div className="field-grid">
          <div className="field">
            <label htmlFor="term-start">
              Start date (YYYY-MM-DD) <span aria-hidden="true">*</span>
            </label>
            <input
              id="term-start"
              name="startDate"
              type="date"
              required
              value={draft.term.startDate}
              className={startError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={startError ? 'true' : 'false'}
              aria-describedby={startError ? 'term-start-error' : undefined}
              onChange={(e) => onChangeTerm('startDate', e.target.value)}
              onBlur={() => onBlurField('term.startDate')}
            />
            {startError ? (
              <p id="term-start-error" className="error-text">Error: {startError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="term-end">
              End date (YYYY-MM-DD){draft.term.type === 'fixed' ? <span aria-hidden="true"> *</span> : ' (optional)'}
            </label>
            <input
              id="term-end"
              name="endDate"
              type="date"
              required={draft.term.type === 'fixed'}
              value={draft.term.endDate}
              className={endError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={endError ? 'true' : 'false'}
              aria-describedby={endError ? 'term-end-error' : undefined}
              onChange={(e) => onChangeTerm('endDate', e.target.value)}
              onBlur={() => onBlurField('term.endDate')}
            />
            {endError ? (
              <p id="term-end-error" className="error-text">Error: {endError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="term-signing">Execution / signing date (YYYY-MM-DD)</label>
            <input
              id="term-signing"
              name="signingDate"
              type="date"
              value={draft.term.signingDate}
              className={signingError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={signingError ? 'true' : 'false'}
              aria-describedby={signingError ? 'term-signing-error' : undefined}
              onChange={(e) => onChangeTerm('signingDate', e.target.value)}
              onBlur={() => onBlurField('term.signingDate')}
            />
            {signingError ? (
              <p id="term-signing-error" className="error-text">Error: {signingError}</p>
            ) : null}
          </div>
        </div>
      </fieldset>

      <div className="step-actions">
        <button type="button" className="btn-secondary" onClick={onBack}>
          Back to Parties
        </button>
        <button type="submit" className="btn-primary">
          Continue to Rent &amp; Deposits
        </button>
      </div>
    </form>
  );
}

export default PropertyTermStep;
