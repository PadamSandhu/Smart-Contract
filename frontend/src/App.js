import React, { Component } from 'react';
import {
  STEPS,
  JURISDICTION_RULES,
  createInitialLeaseDraft,
  createSampleLeaseDraft,
  validateStep,
  validateAllSteps,
  toApiPayload
} from './domain/leaseFormModel';
import { createAgreementClient } from './api/agreementClient';
import StepIndicator from './components/StepIndicator';
import PartiesStep from './components/PartiesStep';
import PropertyTermStep from './components/PropertyTermStep';
import FinancialsStep from './components/FinancialsStep';
import ClausesStep from './components/ClausesStep';
import ReviewVerifyStep from './components/ReviewVerifyStep';
import ClausePreviewPanel from './components/ClausePreviewPanel';

class App extends Component {
  constructor(props) {
    super(props);
    const initialDraft = props.initialDraft || createInitialLeaseDraft();
    this.client = props.apiClient || createAgreementClient({ baseUrl: props.apiBaseUrl || '' });
    this.stepHeadingRef = React.createRef();

    this.state = {
      currentStep: 0,
      draft: initialDraft,
      touched: {},
      completedSteps: {},
      serverValidation: null,
      finalizedAgreement: null,
      isSubmitting: false,
      requestError: null,
      liveAnnouncement: ''
    };

    this.handleSelectStep = this.handleSelectStep.bind(this);
    this.handleLoadSample = this.handleLoadSample.bind(this);
    this.handleResetDraft = this.handleResetDraft.bind(this);
    this.handleBlurField = this.handleBlurField.bind(this);
    this.handleChangeParty = this.handleChangeParty.bind(this);
    this.handleAddParty = this.handleAddParty.bind(this);
    this.handleRemoveParty = this.handleRemoveParty.bind(this);
    this.handleChangeJurisdiction = this.handleChangeJurisdiction.bind(this);
    this.handleChangeProperty = this.handleChangeProperty.bind(this);
    this.handleChangeTerm = this.handleChangeTerm.bind(this);
    this.handleChangeFinancials = this.handleChangeFinancials.bind(this);
    this.handleChangeClauses = this.handleChangeClauses.bind(this);
    this.handleChangeUtility = this.handleChangeUtility.bind(this);
    this.handleSubmitCurrentStep = this.handleSubmitCurrentStep.bind(this);
    this.handleRunValidate = this.handleRunValidate.bind(this);
    this.handleFinalizeAgreement = this.handleFinalizeAgreement.bind(this);
  }

  focusStepHeading() {
    if (this.stepHeadingRef && this.stepHeadingRef.current && typeof this.stepHeadingRef.current.focus === 'function') {
      this.stepHeadingRef.current.focus();
    }
  }

  handleSelectStep(targetIndex) {
    if (targetIndex < 0 || targetIndex >= STEPS.length) {
      return;
    }
    this.setState(
      {
        currentStep: targetIndex,
        liveAnnouncement: 'Navigated to step ' + (targetIndex + 1) + ': ' + STEPS[targetIndex].heading
      },
      () => this.focusStepHeading()
    );
  }

  handleLoadSample() {
    this.setState({
      draft: createSampleLeaseDraft(),
      touched: {},
      completedSteps: { 0: true, 1: true, 2: true, 3: true },
      serverValidation: null,
      finalizedAgreement: null,
      requestError: null,
      liveAnnouncement: 'Loaded sample Ontario residential lease draft.'
    });
  }

  handleResetDraft() {
    this.setState({
      currentStep: 0,
      draft: createInitialLeaseDraft(),
      touched: {},
      completedSteps: {},
      serverValidation: null,
      finalizedAgreement: null,
      requestError: null,
      liveAnnouncement: 'Reset lease composer to blank draft.'
    });
  }

  handleBlurField(fieldPath) {
    this.setState((prev) => ({
      touched: Object.assign({}, prev.touched, { [fieldPath]: true })
    }));
  }

  handleChangeParty(roleKey, index, field, value) {
    this.setState((prev) => {
      const updatedList = prev.draft[roleKey].map((item, idx) =>
        idx === index ? Object.assign({}, item, { [field]: value }) : item
      );
      return {
        draft: Object.assign({}, prev.draft, { [roleKey]: updatedList }),
        finalizedAgreement: null
      };
    });
  }

  handleAddParty(roleKey) {
    this.setState((prev) => {
      if (prev.draft[roleKey].length >= 10) {
        return null;
      }
      return {
        draft: Object.assign({}, prev.draft, {
          [roleKey]: prev.draft[roleKey].concat([{ fullName: '', email: '', phone: '' }])
        }),
        finalizedAgreement: null
      };
    });
  }

  handleRemoveParty(roleKey, index) {
    this.setState((prev) => {
      if (prev.draft[roleKey].length <= 1) {
        return null;
      }
      return {
        draft: Object.assign({}, prev.draft, {
          [roleKey]: prev.draft[roleKey].filter((_, idx) => idx !== index)
        }),
        finalizedAgreement: null
      };
    });
  }

  handleChangeJurisdiction(code) {
    const rule = JURISDICTION_RULES[code] || JURISDICTION_RULES.DEFAULT;
    this.setState((prev) => {
      const currentNotice = Number(prev.draft.clauses.noticePeriodDays) || 0;
      const nextNotice = currentNotice < rule.minNoticeDays ? String(rule.minNoticeDays) : prev.draft.clauses.noticePeriodDays;
      const nextPetDeposit = !rule.allowPetDeposit ? '0' : prev.draft.financials.petDeposit;

      return {
        draft: Object.assign({}, prev.draft, {
          jurisdiction: code,
          property: Object.assign({}, prev.draft.property, {
            region: code === 'DEFAULT' ? prev.draft.property.region : rule.name
          }),
          financials: Object.assign({}, prev.draft.financials, {
            petDeposit: nextPetDeposit
          }),
          clauses: Object.assign({}, prev.draft.clauses, {
            noticePeriodDays: nextNotice
          })
        }),
        finalizedAgreement: null,
        liveAnnouncement: 'Switched statutory profile to ' + rule.name + '.'
      };
    });
  }

  handleChangeProperty(field, value) {
    this.setState((prev) => ({
      draft: Object.assign({}, prev.draft, {
        property: Object.assign({}, prev.draft.property, { [field]: value })
      }),
      finalizedAgreement: null
    }));
  }

  handleChangeTerm(field, value) {
    this.setState((prev) => ({
      draft: Object.assign({}, prev.draft, {
        term: Object.assign({}, prev.draft.term, { [field]: value })
      }),
      finalizedAgreement: null
    }));
  }

  handleChangeFinancials(field, value) {
    this.setState((prev) => ({
      draft: Object.assign({}, prev.draft, {
        financials: Object.assign({}, prev.draft.financials, { [field]: value })
      }),
      finalizedAgreement: null
    }));
  }

  handleChangeClauses(field, value) {
    this.setState((prev) => ({
      draft: Object.assign({}, prev.draft, {
        clauses: Object.assign({}, prev.draft.clauses, { [field]: value })
      }),
      finalizedAgreement: null
    }));
  }

  handleChangeUtility(index, field, value) {
    this.setState((prev) => {
      const nextUtilities = prev.draft.clauses.utilities.map((u, idx) => {
        if (idx !== index) {
          return u;
        }
        const updated = Object.assign({}, u, { [field]: value });
        if (field === 'responsibleParty') {
          if (value === 'landlord') {
            updated.tenantSharePercent = '0';
          } else if (value === 'tenant') {
            updated.tenantSharePercent = '100';
          } else if (updated.tenantSharePercent === '0' || updated.tenantSharePercent === '100') {
            updated.tenantSharePercent = '50';
          }
        }
        return updated;
      });

      return {
        draft: Object.assign({}, prev.draft, {
          clauses: Object.assign({}, prev.draft.clauses, {
            utilities: nextUtilities
          })
        }),
        finalizedAgreement: null
      };
    });
  }

  handleSubmitCurrentStep(event) {
    event.preventDefault();
    const { currentStep, draft } = this.state;
    const stepValidation = validateStep(draft, currentStep);

    if (!stepValidation.valid) {
      const errorTouchMap = {};
      Object.keys(stepValidation.fieldErrors).forEach((key) => {
        errorTouchMap[key] = true;
      });
      this.setState((prev) => ({
        touched: Object.assign({}, prev.touched, errorTouchMap),
        liveAnnouncement:
          'Step ' +
          (currentStep + 1) +
          ' has ' +
          Object.keys(stepValidation.fieldErrors).length +
          ' validation error(s). Review highlighted fields.'
      }));
      return;
    }

    const nextStep = Math.min(currentStep + 1, STEPS.length - 1);
    this.setState(
      (prev) => ({
        completedSteps: Object.assign({}, prev.completedSteps, { [currentStep]: true }),
        currentStep: nextStep,
        liveAnnouncement: 'Step completed. Moved to ' + STEPS[nextStep].heading
      }),
      () => this.focusStepHeading()
    );
  }

  handleRunValidate() {
    const payload = toApiPayload(this.state.draft);
    this.setState({ isSubmitting: true, requestError: null });

    return this.client
      .validateAgreement(payload)
      .then((res) => {
        this.setState({
          isSubmitting: false,
          serverValidation: res.data,
          liveAnnouncement:
            res.data && res.data.valid
              ? 'Server statutory validation succeeded. Canonical SHA-256 preview computed.'
              : 'Server validation reported rule errors.'
        });
        return res;
      })
      .catch((err) => {
        this.setState({
          isSubmitting: false,
          requestError: err && err.message ? err.message : 'Unable to reach validation endpoint.'
        });
      });
  }

  handleFinalizeAgreement() {
    const allCheck = validateAllSteps(this.state.draft);
    if (!allCheck.valid) {
      const allTouched = {};
      Object.keys(allCheck.fieldErrors).forEach((k) => {
        allTouched[k] = true;
      });
      this.setState((prev) => ({
        touched: Object.assign({}, prev.touched, allTouched),
        liveAnnouncement: 'Resolve validation errors before finalizing agreement.'
      }));
      return Promise.resolve(null);
    }

    const payload = toApiPayload(this.state.draft);
    this.setState({ isSubmitting: true, requestError: null });

    return this.client
      .createAgreement(payload)
      .then((res) => {
        if (!res.ok) {
          this.setState({
            isSubmitting: false,
            serverValidation: res.data,
            requestError: 'Agreement could not be finalized due to statutory validation errors.'
          });
          return res;
        }
        this.setState({
          isSubmitting: false,
          finalizedAgreement: res.data,
          serverValidation: Object.assign({ valid: true }, res.data),
          liveAnnouncement: 'Lease agreement finalized and sealed with SHA-256 digest ' + res.data.id + '.'
        });
        return res;
      })
      .catch((err) => {
        this.setState({
          isSubmitting: false,
          requestError: err && err.message ? err.message : 'Unable to reach agreement creation endpoint.'
        });
      });
  }

  render() {
    const {
      currentStep,
      draft,
      touched,
      completedSteps,
      serverValidation,
      finalizedAgreement,
      isSubmitting,
      requestError,
      liveAnnouncement
    } = this.state;

    const activeStepMeta = STEPS[currentStep];
    const stepValidation = validateStep(draft, currentStep);
    const allValidation = validateAllSteps(draft);
    const latestDigest = finalizedAgreement
      ? finalizedAgreement.digest
      : serverValidation && serverValidation.digest
        ? serverValidation.digest
        : null;
    const documentUrl = finalizedAgreement ? this.client.getDocumentUrl(finalizedAgreement.id) : null;

    return (
      <div className="app-shell">
        <a className="visually-hidden" href="#main-content">
          Skip to main content
        </a>

        <div aria-live="polite" className="visually-hidden">
          {liveAnnouncement}
        </div>

        <header className="site-header">
          <div className="header-inner">
            <div>
              <p className="brand-kicker">Deterministic Statutory Lease Engine</p>
              <h1 className="site-title">Residential Lease Composer</h1>
            </div>
            <div className="header-actions">
              <button type="button" className="btn-secondary" onClick={this.handleLoadSample}>
                Load Sample Ontario Lease
              </button>
              <button type="button" className="btn-secondary" onClick={this.handleResetDraft}>
                Reset Draft
              </button>
            </div>
          </div>
        </header>

        <StepIndicator
          steps={STEPS}
          currentStep={currentStep}
          completedSteps={completedSteps}
          onSelectStep={this.handleSelectStep}
        />

        <div className="workspace-grid">
          <main id="main-content" className="composer-main">
            <h2 ref={this.stepHeadingRef} tabIndex={-1} className="step-heading">
              Step {currentStep + 1} of {STEPS.length}: {activeStepMeta.heading}
            </h2>

            {currentStep === 0 ? (
              <PartiesStep
                draft={draft}
                touched={touched}
                errors={stepValidation.fieldErrors}
                onChangeParty={this.handleChangeParty}
                onBlurField={this.handleBlurField}
                onAddParty={this.handleAddParty}
                onRemoveParty={this.handleRemoveParty}
                onSubmitStep={this.handleSubmitCurrentStep}
              />
            ) : null}

            {currentStep === 1 ? (
              <PropertyTermStep
                draft={draft}
                touched={touched}
                errors={stepValidation.fieldErrors}
                onChangeJurisdiction={this.handleChangeJurisdiction}
                onChangeProperty={this.handleChangeProperty}
                onChangeTerm={this.handleChangeTerm}
                onBlurField={this.handleBlurField}
                onBack={() => this.handleSelectStep(0)}
                onSubmitStep={this.handleSubmitCurrentStep}
              />
            ) : null}

            {currentStep === 2 ? (
              <FinancialsStep
                draft={draft}
                touched={touched}
                errors={stepValidation.fieldErrors}
                onChangeFinancials={this.handleChangeFinancials}
                onBlurField={this.handleBlurField}
                onBack={() => this.handleSelectStep(1)}
                onSubmitStep={this.handleSubmitCurrentStep}
              />
            ) : null}

            {currentStep === 3 ? (
              <ClausesStep
                draft={draft}
                touched={touched}
                errors={stepValidation.fieldErrors}
                warnings={stepValidation.warnings}
                onChangeClauses={this.handleChangeClauses}
                onChangeUtility={this.handleChangeUtility}
                onBlurField={this.handleBlurField}
                onBack={() => this.handleSelectStep(2)}
                onSubmitStep={this.handleSubmitCurrentStep}
              />
            ) : null}

            {currentStep === 4 ? (
              <ReviewVerifyStep
                allValidation={allValidation}
                serverValidation={serverValidation}
                finalizedAgreement={finalizedAgreement}
                documentUrl={documentUrl}
                isSubmitting={isSubmitting}
                requestError={requestError}
                onRunValidate={this.handleRunValidate}
                onFinalizeAgreement={this.handleFinalizeAgreement}
                onBack={() => this.handleSelectStep(3)}
              />
            ) : null}
          </main>

          <ClausePreviewPanel
            draft={draft}
            allValidation={allValidation}
            latestDigest={latestDigest}
          />
        </div>
      </div>
    );
  }
}

export default App;
