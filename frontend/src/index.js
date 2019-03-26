import React from 'react';
import ReactDOM from 'react-dom';
import App from './App';

const rootElement = typeof document !== 'undefined' ? document.getElementById('root') : null;
if (rootElement) {
  ReactDOM.render(<App />, rootElement);
}
