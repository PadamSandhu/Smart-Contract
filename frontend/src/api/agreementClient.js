function createAgreementClient(options) {
  const opts = options || {};
  const baseUrl = String(opts.baseUrl || '').replace(/\/+$/, '');
  const fetchFn = opts.fetchImpl || (typeof window !== 'undefined' && window.fetch ? window.fetch.bind(window) : null);

  function ensureFetch() {
    if (typeof fetchFn !== 'function') {
      return Promise.reject(new Error('No fetch implementation configured for agreementClient'));
    }
    return Promise.resolve(fetchFn);
  }

  function requestJson(path, init) {
    return ensureFetch().then((fn) =>
      fn(baseUrl + path, Object.assign({
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json'
        }
      }, init)).then((response) =>
        response.text().then((rawText) => {
          let parsed = null;
          if (rawText) {
            try {
              parsed = JSON.parse(rawText);
            } catch (err) {
              throw new Error('Unexpected non-JSON response (HTTP ' + response.status + ')');
            }
          }
          return {
            ok: response.ok,
            status: response.status,
            data: parsed
          };
        })
      )
    );
  }

  return {
    validateAgreement: function validateAgreement(payload) {
      return requestJson('/api/agreements/validate', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },
    createAgreement: function createAgreement(payload) {
      return requestJson('/api/agreements', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },
    getAgreement: function getAgreement(id) {
      return requestJson('/api/agreements/' + encodeURIComponent(id), {
        method: 'GET'
      });
    },
    getDocumentUrl: function getDocumentUrl(id) {
      return baseUrl + '/api/agreements/' + encodeURIComponent(id) + '/document';
    }
  };
}

export {
  createAgreementClient
};
