import assert from 'assert';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import App from '../frontend/src/App';
import {
  createInitialLeaseDraft,
  createSampleLeaseDraft,
  computeStatutoryCaps,
  validateStep,
  validateAllSteps,
  toApiPayload
} from '../frontend/src/domain/leaseFormModel';
import { createAgreementClient } from '../frontend/src/api/agreementClient';
import { evaluateLeaseAgreement } from '../backend/src/engine';
import { createAgreementStore } from '../backend/src/store/agreementStore';

function createInProcessApiClient() {
  const store = createAgreementStore({
    now: () => '2019-07-21T21:00:00.000Z',
    generateId: () => 'agr_uitest0000000001'
  });

  const mockFetch = (url, init) => {
    const body = init && init.body ? JSON.parse(init.body) : null;
    if (url.endsWith('/api/agreements/validate')) {
      const evaluation = evaluateLeaseAgreement(body);
      return Promise.resolve({
        ok: true,
        status: 200,
        text: () => Promise.resolve(JSON.stringify(evaluation))
      });
    }
    if (url.endsWith('/api/agreements') && init.method === 'POST') {
      const evaluation = evaluateLeaseAgreement(body);
      if (!evaluation.valid) {
        return Promise.resolve({
          ok: false,
          status: 422,
          text: () => Promise.resolve(JSON.stringify(evaluation))
        });
      }
      const created = store.create(evaluation);
      const responsePayload = Object.assign({}, created.record, {
        integrity: created.integrity
      });
      return Promise.resolve({
        ok: true,
        status: 201,
        text: () => Promise.resolve(JSON.stringify(responsePayload))
      });
    }
    return Promise.resolve({
      ok: false,
      status: 404,
      text: () => Promise.resolve(JSON.stringify({ error: 'Not found' }))
    });
  };

  return createAgreementClient({
    baseUrl: 'http://localhost:8080',
    fetchImpl: mockFetch
  });
}

describe('React Frontend Lease Composer & Form Model', () => {
  it('validates step transitions, statutory deposit caps, and API payload serialization', () => {
    const blank = createInitialLeaseDraft();
    const step0Check = validateStep(blank, 0);
    assert.strictEqual(step0Check.valid, false);
    assert.ok(step0Check.fieldErrors['landlords.0.fullName']);
    assert.ok(step0Check.fieldErrors['tenants.0.email']);

    const sample = createSampleLeaseDraft();
    const allValid = validateAllSteps(sample);
    assert.strictEqual(allValid.valid, true);

    const bcDraft = Object.assign({}, sample, { jurisdiction: 'BC' });
    const bcCaps = computeStatutoryCaps(bcDraft);
    assert.strictEqual(bcCaps.maxSecurityDeposit, 1100);
    const bcFinancialCheck = validateStep(bcDraft, 2);
    assert.strictEqual(bcFinancialCheck.valid, false);
    assert.ok(bcFinancialCheck.fieldErrors['financials.securityDeposit']);

    const apiPayload = toApiPayload(sample);
    const backendEval = evaluateLeaseAgreement(apiPayload);
    assert.strictEqual(backendEval.valid, true);
  });

  it('handles non-JSON HTTP responses defensively in agreementClient', async () => {
    const badClient = createAgreementClient({
      baseUrl: 'http://localhost:8080',
      fetchImpl: () =>
        Promise.resolve({
          ok: false,
          status: 502,
          text: () => Promise.resolve('<html>Bad Gateway</html>')
        })
    });

    await assert.rejects(
      () => badClient.validateAgreement({}),
      /Unexpected non-JSON response \(HTTP 502\)/
    );
  });

  it('defers aria-invalid errors until user interaction and seals a finalized agreement end-to-end', async () => {
    const client = createInProcessApiClient();
    let renderer;

    TestRenderer.act(() => {
      renderer = TestRenderer.create(<App apiClient={client} />);
    });

    const root = renderer.root;
    const initialInputs = root.findAllByType('input');
    initialInputs.forEach((input) => {
      assert.strictEqual(input.props['aria-invalid'], 'false');
    });
    assert.strictEqual(
      root.findAll((node) => node.type === 'p' && node.props.className === 'error-text').length,
      0
    );

    const step0Form = root.findByType('form');
    TestRenderer.act(() => {
      step0Form.props.onSubmit({ preventDefault: () => {} });
    });

    const errorNodesAfterSubmit = root.findAll(
      (node) => node.type === 'p' && node.props.className === 'error-text'
    );
    assert.ok(errorNodesAfterSubmit.length >= 4);
    const landlordNameInput = root.find((node) => node.type === 'input' && node.props.id === 'landlords-0-name');
    assert.strictEqual(landlordNameInput.props['aria-invalid'], 'true');

    const loadSampleBtn = root.find(
      (node) =>
        node.type === 'button' &&
        Array.isArray(node.children) &&
        node.children.join('').includes('Load Sample Ontario Lease')
    );
    TestRenderer.act(() => {
      loadSampleBtn.props.onClick();
    });

    for (let step = 0; step < 4; step += 1) {
      const form = root.findByType('form');
      TestRenderer.act(() => {
        form.props.onSubmit({ preventDefault: () => {} });
      });
    }

    const finalizeBtn = root.find(
      (node) =>
        node.type === 'button' &&
        Array.isArray(node.children) &&
        node.children.join('').includes('Finalize & Seal Lease Agreement')
    );

    await TestRenderer.act(async () => {
      await finalizeBtn.props.onClick();
    });

    const serializedText = JSON.stringify(renderer.toJSON());
    assert.ok(serializedText.includes('agr_uitest0000000001'));
    assert.ok(serializedText.includes('VERIFIED (TAMPER-EVIDENT)'));
    assert.ok(serializedText.includes('AGREEMENT_CREATED'));
    assert.ok(
      serializedText.includes('http://localhost:8080/api/agreements/agr_uitest0000000001/document')
    );
  });

  it('supports adding/removing parties, shared utility split editing, and SHA-256 preview validation', async () => {
    const client = createInProcessApiClient();
    let renderer;

    TestRenderer.act(() => {
      renderer = TestRenderer.create(<App apiClient={client} initialDraft={createSampleLeaseDraft()} />);
    });

    const root = renderer.root;
    const addTenantBtn = root.find(
      (node) =>
        node.type === 'button' &&
        Array.isArray(node.children) &&
        node.children.join('').includes('Add another tenant')
    );

    TestRenderer.act(() => {
      addTenantBtn.props.onClick();
    });

    assert.ok(root.find((node) => node.type === 'input' && node.props.id === 'tenants-1-name'));

    const removeTenantBtn = root.find(
      (node) =>
        node.type === 'button' &&
        node.props['aria-label'] === 'Remove tenant Tenant #2'
    );

    TestRenderer.act(() => {
      removeTenantBtn.props.onClick();
    });

    assert.strictEqual(
      root.findAll((node) => node.type === 'input' && node.props.id === 'tenants-1-name').length,
      0
    );

    const stepButtons = root.findAll((node) => node.type === 'button' && String(node.props.className || '').includes('step-btn'));
    TestRenderer.act(() => {
      stepButtons[3].props.onClick();
    });

    const utilityPartySelect = root.find((node) => node.type === 'select' && node.props.id === 'utility-0-party');
    TestRenderer.act(() => {
      utilityPartySelect.props.onChange({ target: { value: 'shared' } });
    });

    const shareInput = root.find((node) => node.type === 'input' && node.props.id === 'utility-0-share');
    assert.strictEqual(shareInput.props.value, '50');

    TestRenderer.act(() => {
      shareInput.props.onChange({ target: { value: '120' } });
      shareInput.props.onBlur();
    });

    const updatedShareInput = root.find((node) => node.type === 'input' && node.props.id === 'utility-0-share');
    assert.strictEqual(updatedShareInput.props['aria-invalid'], 'true');

    TestRenderer.act(() => {
      updatedShareInput.props.onChange({ target: { value: '60' } });
    });

    const fixedShareInput = root.find((node) => node.type === 'input' && node.props.id === 'utility-0-share');
    assert.strictEqual(fixedShareInput.props['aria-invalid'], 'false');

    TestRenderer.act(() => {
      stepButtons[4].props.onClick();
    });

    const previewValidateBtn = root.find(
      (node) =>
        node.type === 'button' &&
        Array.isArray(node.children) &&
        node.children.join('').includes('Validate & Compute SHA-256 Preview')
    );

    await TestRenderer.act(async () => {
      await previewValidateBtn.props.onClick();
    });

    const jsonText = JSON.stringify(renderer.toJSON());
    assert.ok(jsonText.includes('Canonical SHA-256 Cryptographic Summary'));
  });
});
