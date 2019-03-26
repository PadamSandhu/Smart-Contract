import React from 'react';

function ReviewVerifyStep(props) {
  const {
    allValidation,
    serverValidation,
    finalizedAgreement,
    documentUrl,
    isSubmitting,
    requestError,
    onRunValidate,
    onFinalizeAgreement,
    onBack
  } = props;

  const clientErrorKeys = Object.keys(allValidation.fieldErrors || {});
  const activeDigest = finalizedAgreement
    ? finalizedAgreement.digest
    : serverValidation && serverValidation.digest
      ? serverValidation.digest
      : null;

  const activeClauses = finalizedAgreement
    ? finalizedAgreement.clauses
    : serverValidation && serverValidation.clauses
      ? serverValidation.clauses
      : [];

  return (
    <div className="review-container">
      {clientErrorKeys.length > 0 ? (
        <div className="error-summary" role="alert">
          <h3>Resolve validation issues before finalizing</h3>
          <ul>
            {clientErrorKeys.map((key) => (
              <li key={key}>{allValidation.fieldErrors[key]}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="valid-banner">
          <p>
            <strong>Client-side statutory precheck passed.</strong> Run server rule verification or finalize to seal the agreement with a canonical SHA-256 digest and audit trail.
          </p>
        </div>
      )}

      {requestError ? (
        <div className="error-summary" role="alert">
          <p>Error: {requestError}</p>
        </div>
      ) : null}

      {serverValidation && !serverValidation.valid && serverValidation.errors ? (
        <div className="error-summary" role="alert">
          <h3>Server Statutory Validation Errors</h3>
          <ul>
            {serverValidation.errors.map((err, idx) => (
              <li key={err.code + '-' + idx}>
                <strong>{err.code}</strong> ({err.field}): {err.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="step-actions">
        <button type="button" className="btn-secondary" onClick={onBack}>
          Back to Utilities &amp; Rules
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={isSubmitting}
          onClick={onRunValidate}
        >
          Validate &amp; Compute SHA-256 Preview
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={isSubmitting || clientErrorKeys.length > 0}
          onClick={onFinalizeAgreement}
        >
          {isSubmitting ? 'Finalizing...' : 'Finalize & Seal Lease Agreement'}
        </button>
      </div>

      {activeDigest ? (
        <section className="digest-card" aria-labelledby="sha-heading">
          <h3 id="sha-heading">Canonical SHA-256 Cryptographic Summary</h3>
          <dl className="digest-list">
            {finalizedAgreement ? (
              <div className="digest-row">
                <dt>Agreement ID</dt>
                <dd className="mono">{finalizedAgreement.id}</dd>
              </div>
            ) : null}
            {finalizedAgreement && finalizedAgreement.integrity ? (
              <div className="digest-row">
                <dt>Integrity Status</dt>
                <dd>
                  <span className="badge-verified">
                    {finalizedAgreement.integrity.verified ? 'VERIFIED (TAMPER-EVIDENT)' : 'TAMPER DETECTED'}
                  </span>
                </dd>
              </div>
            ) : null}
            <div className="digest-row">
              <dt>Canonical Agreement SHA-256</dt>
              <dd className="mono">{activeDigest.agreementHash}</dd>
            </div>
            <div className="digest-row">
              <dt>Normalized Terms SHA-256</dt>
              <dd className="mono">{activeDigest.termsHash}</dd>
            </div>
            <div className="digest-row">
              <dt>Synthesized Clauses SHA-256</dt>
              <dd className="mono">{activeDigest.clausesHash}</dd>
            </div>
          </dl>

          {finalizedAgreement && documentUrl ? (
            <p className="document-link-wrap">
              <a
                href={documentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-link"
              >
                Open Printable Lease Document ({finalizedAgreement.id})
              </a>
            </p>
          ) : null}
        </section>
      ) : null}

      {finalizedAgreement && finalizedAgreement.auditTrail ? (
        <section className="audit-section" aria-labelledby="audit-heading">
          <h3 id="audit-heading">Hash-Chained Audit Log</h3>
          <table className="audit-table">
            <caption>Immutable Agreement Event Chain</caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Action</th>
                <th scope="col">Timestamp (UTC)</th>
                <th scope="col">Entry SHA-256</th>
              </tr>
            </thead>
            <tbody>
              {finalizedAgreement.auditTrail.map((entry) => (
                <tr key={entry.sequence}>
                  <td>{entry.sequence}</td>
                  <td>{entry.action}</td>
                  <td>{entry.timestamp}</td>
                  <td className="mono">{entry.entryHash}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {activeClauses.length > 0 ? (
        <section className="compiled-clauses" aria-labelledby="compiled-clauses-heading">
          <h3 id="compiled-clauses-heading">Synthesized Legal Clauses ({activeClauses.length})</h3>
          {activeClauses.map((clause) => (
            <article key={clause.id} className="compiled-clause-card">
              <h4>Clause {clause.number}. {clause.title}</h4>
              <p>{clause.text}</p>
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}

export default ReviewVerifyStep;
