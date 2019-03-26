import React from 'react';
import { buildLiveClausePreview, computeStatutoryCaps } from '../domain/leaseFormModel';

function ClausePreviewPanel(props) {
  const { draft, allValidation, latestDigest } = props;
  const previewItems = buildLiveClausePreview(draft);
  const caps = computeStatutoryCaps(draft);
  const errorCount = Object.keys(allValidation.fieldErrors || {}).length;

  return (
    <aside aria-label="Live clause preview" className="preview-panel">
      <div className="preview-header">
        <h2 className="preview-title">Live Clause &amp; Rule Preview</h2>
        <p className="preview-status">
          {errorCount === 0
            ? 'All statutory & field rules satisfied'
            : errorCount + ' field rule(s) pending completion'}
        </p>
      </div>

      <div className="preview-statute-box">
        <p className="preview-statute-name">{caps.rule.name} Profile</p>
        <p className="preview-statute-sub">
          Deposit cap: {caps.rule.currency} {caps.maxSecurityDeposit.toFixed(2)} &middot; Min notice: {caps.rule.minNoticeDays} days
        </p>
      </div>

      <div className="preview-clauses-list">
        {previewItems.map((item) => (
          <div key={item.title} className="preview-clause-item">
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </div>
        ))}
      </div>

      {latestDigest ? (
        <div className="preview-digest-box">
          <h3>Latest Verified SHA-256</h3>
          <p className="mono">{latestDigest.agreementHash}</p>
        </div>
      ) : null}
    </aside>
  );
}

export default ClausePreviewPanel;
