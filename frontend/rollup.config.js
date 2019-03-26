'use strict';

const path = require('path');
const resolve = require('rollup-plugin-node-resolve');
const commonjs = require('rollup-plugin-commonjs');
const babel = require('rollup-plugin-babel');
const replace = require('rollup-plugin-replace');

const frontendRoot = __dirname;

module.exports = {
  input: path.join(frontendRoot, 'src', 'index.js'),
  output: {
    file: path.join(frontendRoot, 'build', 'bundle.js'),
    format: 'iife',
    name: 'SmartContractLeaseApp',
    sourcemap: false
  },
  plugins: [
    replace({
      'process.env.NODE_ENV': JSON.stringify('production')
    }),
    resolve({
      browser: true,
      extensions: ['.js', '.jsx']
    }),
    babel({
      exclude: 'node_modules/**',
      babelrc: false,
      presets: [
        [
          '@babel/preset-env',
          {
            modules: false,
            targets: {
              browsers: ['> 1%', 'last 2 versions', 'not dead']
            }
          }
        ],
        '@babel/preset-react'
      ]
    }),
    commonjs({
      include: /node_modules/,
      namedExports: {
        'node_modules/react/index.js': [
          'Component',
          'PureComponent',
          'Fragment',
          'Children',
          'createElement',
          'cloneElement',
          'createRef',
          'useState',
          'useEffect',
          'useRef'
        ],
        'node_modules/react-dom/index.js': ['render']
      }
    })
  ]
};
