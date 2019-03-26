import React from 'react';

function PartyGroup(props) {
  const {
    roleKey,
    legendText,
    singularLabel,
    parties,
    touched,
    errors,
    onChangeParty,
    onBlurField,
    onAddParty,
    onRemoveParty
  } = props;

  return (
    <fieldset className="form-fieldset">
      <legend className="fieldset-legend">{legendText}</legend>
      {parties.map((party, index) => {
        const namePath = roleKey + '.' + index + '.fullName';
        const emailPath = roleKey + '.' + index + '.email';
        const phonePath = roleKey + '.' + index + '.phone';

        const nameError = touched[namePath] ? errors[namePath] : null;
        const emailError = touched[emailPath] ? errors[emailPath] : null;
        const phoneError = touched[phonePath] ? errors[phonePath] : null;

        const nameId = roleKey + '-' + index + '-name';
        const emailId = roleKey + '-' + index + '-email';
        const phoneId = roleKey + '-' + index + '-phone';

        const displayName = String(party.fullName || '').trim() || singularLabel + ' #' + (index + 1);

        return (
          <div key={roleKey + '-' + index} className="party-card">
            <div className="party-card-header">
              <h3 className="party-card-title">{singularLabel} #{index + 1}</h3>
              {parties.length > 1 ? (
                <button
                  type="button"
                  className="btn-secondary btn-small"
                  aria-label={'Remove ' + singularLabel.toLowerCase() + ' ' + displayName}
                  onClick={() => onRemoveParty(roleKey, index)}
                >
                  Remove
                </button>
              ) : null}
            </div>

            <div className="field-grid">
              <div className="field">
                <label htmlFor={nameId}>
                  Full legal name <span aria-hidden="true">*</span>
                </label>
                <input
                  id={nameId}
                  name={nameId}
                  type="text"
                  autoComplete="name"
                  required
                  value={party.fullName}
                  className={nameError ? 'field-input field-input-invalid' : 'field-input'}
                  aria-invalid={nameError ? 'true' : 'false'}
                  aria-describedby={nameError ? nameId + '-error' : undefined}
                  onChange={(e) => onChangeParty(roleKey, index, 'fullName', e.target.value)}
                  onBlur={() => onBlurField(namePath)}
                />
                {nameError ? (
                  <p id={nameId + '-error'} className="error-text">
                    Error: {nameError}
                  </p>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor={emailId}>
                  Notice email <span aria-hidden="true">*</span>
                </label>
                <input
                  id={emailId}
                  name={emailId}
                  type="email"
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck="false"
                  required
                  value={party.email}
                  className={emailError ? 'field-input field-input-invalid' : 'field-input'}
                  aria-invalid={emailError ? 'true' : 'false'}
                  aria-describedby={emailError ? emailId + '-error' : undefined}
                  onChange={(e) => onChangeParty(roleKey, index, 'email', e.target.value)}
                  onBlur={() => onBlurField(emailPath)}
                />
                {emailError ? (
                  <p id={emailId + '-error'} className="error-text">
                    Error: {emailError}
                  </p>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor={phoneId}>Telephone (optional)</label>
                <input
                  id={phoneId}
                  name={phoneId}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={party.phone}
                  className={phoneError ? 'field-input field-input-invalid' : 'field-input'}
                  aria-invalid={phoneError ? 'true' : 'false'}
                  aria-describedby={phoneError ? phoneId + '-error' : undefined}
                  onChange={(e) => onChangeParty(roleKey, index, 'phone', e.target.value)}
                  onBlur={() => onBlurField(phonePath)}
                />
                {phoneError ? (
                  <p id={phoneId + '-error'} className="error-text">
                    Error: {phoneError}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}

      {parties.length < 10 ? (
        <button
          type="button"
          className="btn-secondary"
          onClick={() => onAddParty(roleKey)}
        >
          Add another {singularLabel.toLowerCase()}
        </button>
      ) : null}
    </fieldset>
  );
}

function PartiesStep(props) {
  const {
    draft,
    touched,
    errors,
    onChangeParty,
    onBlurField,
    onAddParty,
    onRemoveParty,
    onSubmitStep
  } = props;

  return (
    <form onSubmit={onSubmitStep} noValidate>
      <PartyGroup
        roleKey="landlords"
        legendText="Landlord(s)"
        singularLabel="Landlord"
        parties={draft.landlords}
        touched={touched}
        errors={errors}
        onChangeParty={onChangeParty}
        onBlurField={onBlurField}
        onAddParty={onAddParty}
        onRemoveParty={onRemoveParty}
      />

      <PartyGroup
        roleKey="tenants"
        legendText="Tenant(s)"
        singularLabel="Tenant"
        parties={draft.tenants}
        touched={touched}
        errors={errors}
        onChangeParty={onChangeParty}
        onBlurField={onBlurField}
        onAddParty={onAddParty}
        onRemoveParty={onRemoveParty}
      />

      <div className="step-actions">
        <button type="submit" className="btn-primary">
          Continue to Premises &amp; Term
        </button>
      </div>
    </form>
  );
}

export default PartiesStep;
