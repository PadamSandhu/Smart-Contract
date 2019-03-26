import React from 'react';
import { JURISDICTION_RULES } from '../domain/leaseFormModel';

function ClausesStep(props) {
  const {
    draft,
    touched,
    errors,
    warnings,
    onChangeClauses,
    onChangeUtility,
    onBlurField,
    onBack,
    onSubmitStep
  } = props;

  const rule = JURISDICTION_RULES[draft.jurisdiction] || JURISDICTION_RULES.DEFAULT;

  function fieldError(path) {
    return touched[path] ? errors[path] : null;
  }

  const noticeError = fieldError('clauses.noticePeriodDays');
  const entryError = fieldError('clauses.entryNoticeHours');
  const subletError = fieldError('clauses.subletPolicy');

  return (
    <form onSubmit={onSubmitStep} noValidate>
      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Statutory Notice Periods</legend>
        <div className="field-grid">
          <div className="field">
            <label htmlFor="clause-notice-days">
              Termination notice (days) <span aria-hidden="true">*</span>
            </label>
            <span id="clause-notice-hint" className="field-hint">
              Statutory minimum in {rule.name}: {rule.minNoticeDays} days
            </span>
            <input
              id="clause-notice-days"
              name="noticePeriodDays"
              type="text"
              inputMode="numeric"
              required
              value={draft.clauses.noticePeriodDays}
              className={noticeError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={noticeError ? 'true' : 'false'}
              aria-describedby={noticeError ? 'clause-notice-hint clause-notice-error' : 'clause-notice-hint'}
              onChange={(e) => onChangeClauses('noticePeriodDays', e.target.value)}
              onBlur={() => onBlurField('clauses.noticePeriodDays')}
            />
            {noticeError ? (
              <p id="clause-notice-error" className="error-text">Error: {noticeError}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="clause-entry-hours">
              Landlord entry notice (hours) <span aria-hidden="true">*</span>
            </label>
            <span id="clause-entry-hint" className="field-hint">
              Statutory minimum in {rule.name}: {rule.minEntryHours} hours
            </span>
            <input
              id="clause-entry-hours"
              name="entryNoticeHours"
              type="text"
              inputMode="numeric"
              required
              value={draft.clauses.entryNoticeHours}
              className={entryError ? 'field-input field-input-invalid' : 'field-input'}
              aria-invalid={entryError ? 'true' : 'false'}
              aria-describedby={entryError ? 'clause-entry-hint clause-entry-error' : 'clause-entry-hint'}
              onChange={(e) => onChangeClauses('entryNoticeHours', e.target.value)}
              onBlur={() => onBlurField('clauses.entryNoticeHours')}
            />
            {entryError ? (
              <p id="clause-entry-error" className="error-text">Error: {entryError}</p>
            ) : null}
          </div>
        </div>
      </fieldset>

      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Pets Policy</legend>
        <div className="radio-stack">
          <div className="choice-row">
            <input
              id="pets-permitted"
              name="petsPolicy"
              type="radio"
              value="permitted"
              checked={draft.clauses.petsPolicy === 'permitted'}
              onChange={() => onChangeClauses('petsPolicy', 'permitted')}
            />
            <label htmlFor="pets-permitted">Permitted</label>
          </div>
          <div className="choice-row">
            <input
              id="pets-restricted"
              name="petsPolicy"
              type="radio"
              value="restricted"
              checked={draft.clauses.petsPolicy === 'restricted'}
              onChange={() => onChangeClauses('petsPolicy', 'restricted')}
            />
            <label htmlFor="pets-restricted">Permitted subject to building / condo rules</label>
          </div>
          <div className="choice-row">
            <input
              id="pets-prohibited"
              name="petsPolicy"
              type="radio"
              value="prohibited"
              checked={draft.clauses.petsPolicy === 'prohibited'}
              onChange={() => onChangeClauses('petsPolicy', 'prohibited')}
            />
            <label htmlFor="pets-prohibited">Prohibited</label>
          </div>
        </div>

        {warnings && warnings.length > 0 ? (
          <div className="notice-banner">
            {warnings.map((w, idx) => (
              <p key={idx} className="notice-text">Statutory notice: {w}</p>
            ))}
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="pets-details">Pet policy notes (optional)</label>
          <input
            id="pets-details"
            name="petsDetails"
            type="text"
            maxLength="240"
            value={draft.clauses.petsDetails}
            className="field-input"
            aria-invalid="false"
            onChange={(e) => onChangeClauses('petsDetails', e.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Smoking Policy</legend>
        <div className="radio-stack">
          <div className="choice-row">
            <input
              id="smoke-prohibited"
              name="smokingPolicy"
              type="radio"
              value="prohibited"
              checked={draft.clauses.smokingPolicy === 'prohibited'}
              onChange={() => onChangeClauses('smokingPolicy', 'prohibited')}
            />
            <label htmlFor="smoke-prohibited">Strictly prohibited on the premises</label>
          </div>
          <div className="choice-row">
            <input
              id="smoke-outdoor"
              name="smokingPolicy"
              type="radio"
              value="outdoor-only"
              checked={draft.clauses.smokingPolicy === 'outdoor-only'}
              onChange={() => onChangeClauses('smokingPolicy', 'outdoor-only')}
            />
            <label htmlFor="smoke-outdoor">Designated outdoor areas only</label>
          </div>
          <div className="choice-row">
            <input
              id="smoke-permitted"
              name="smokingPolicy"
              type="radio"
              value="permitted"
              checked={draft.clauses.smokingPolicy === 'permitted'}
              onChange={() => onChangeClauses('smokingPolicy', 'permitted')}
            />
            <label htmlFor="smoke-permitted">Subject only to municipal common-area by-laws</label>
          </div>
        </div>
      </fieldset>

      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Subletting and Assignment</legend>
        <div className="radio-stack">
          <div className="choice-row">
            <input
              id="sublet-consent"
              name="subletPolicy"
              type="radio"
              value="written-consent"
              checked={draft.clauses.subletPolicy === 'written-consent'}
              aria-invalid={subletError ? 'true' : 'false'}
              aria-describedby={subletError ? 'sublet-error' : undefined}
              onChange={() => onChangeClauses('subletPolicy', 'written-consent')}
            />
            <label htmlFor="sublet-consent">Allowed with prior written landlord consent (not unreasonably withheld)</label>
          </div>
          <div className="choice-row">
            <input
              id="sublet-permitted"
              name="subletPolicy"
              type="radio"
              value="permitted"
              checked={draft.clauses.subletPolicy === 'permitted'}
              aria-invalid={subletError ? 'true' : 'false'}
              onChange={() => onChangeClauses('subletPolicy', 'permitted')}
            />
            <label htmlFor="sublet-permitted">Permitted upon written notice</label>
          </div>
          <div className="choice-row">
            <input
              id="sublet-prohibited"
              name="subletPolicy"
              type="radio"
              value="prohibited"
              checked={draft.clauses.subletPolicy === 'prohibited'}
              aria-invalid={subletError ? 'true' : 'false'}
              onChange={() => {
                onChangeClauses('subletPolicy', 'prohibited');
                onBlurField('clauses.subletPolicy');
              }}
            />
            <label htmlFor="sublet-prohibited">Prohibited (valid only where permitted by statute)</label>
          </div>
        </div>
        {subletError ? (
          <p id="sublet-error" className="error-text">Error: {subletError}</p>
        ) : null}
      </fieldset>

      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Utilities and Services Allocation</legend>
        {draft.clauses.utilities.map((utility, idx) => {
          const sharePath = 'clauses.utilities.' + idx + '.tenantSharePercent';
          const shareError = fieldError(sharePath);
          const partySelectId = 'utility-' + idx + '-party';
          const shareInputId = 'utility-' + idx + '-share';

          return (
            <div key={utility.name + '-' + idx} className="utility-row">
              <div className="utility-name">{utility.name}</div>
              <div className="field">
                <label htmlFor={partySelectId}>Responsible party for {utility.name}</label>
                <select
                  id={partySelectId}
                  name={partySelectId}
                  value={utility.responsibleParty}
                  className="field-input"
                  aria-invalid="false"
                  onChange={(e) => onChangeUtility(idx, 'responsibleParty', e.target.value)}
                >
                  <option value="landlord">Landlord (100%)</option>
                  <option value="tenant">Tenant (100%)</option>
                  <option value="shared">Shared percentage</option>
                </select>
              </div>
              {utility.responsibleParty === 'shared' ? (
                <div className="field">
                  <label htmlFor={shareInputId}>Tenant share % (1 to 99)</label>
                  <input
                    id={shareInputId}
                    name={shareInputId}
                    type="text"
                    inputMode="numeric"
                    value={utility.tenantSharePercent}
                    className={shareError ? 'field-input field-input-invalid' : 'field-input'}
                    aria-invalid={shareError ? 'true' : 'false'}
                    aria-describedby={shareError ? shareInputId + '-error' : undefined}
                    onChange={(e) => onChangeUtility(idx, 'tenantSharePercent', e.target.value)}
                    onBlur={() => onBlurField(sharePath)}
                  />
                  {shareError ? (
                    <p id={shareInputId + '-error'} className="error-text">Error: {shareError}</p>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </fieldset>

      <fieldset className="form-fieldset">
        <legend className="fieldset-legend">Additional Riders (Optional)</legend>
        <div className="field">
          <label htmlFor="additional-terms">Custom clauses (one per line, max 5)</label>
          <textarea
            id="additional-terms"
            name="additionalTermsText"
            rows="3"
            value={draft.clauses.additionalTermsText}
            className="field-input"
            aria-invalid="false"
            onChange={(e) => onChangeClauses('additionalTermsText', e.target.value)}
          />
        </div>
      </fieldset>

      <div className="step-actions">
        <button type="button" className="btn-secondary" onClick={onBack}>
          Back to Rent &amp; Deposits
        </button>
        <button type="submit" className="btn-primary">
          Review &amp; Verify Agreement
        </button>
      </div>
    </form>
  );
}

export default ClausesStep;
