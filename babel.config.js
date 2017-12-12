'use strict';

module.exports = {
  presets: [
    [
      '@babel/preset-env',
      {
        targets: {
          node: '10',
          browsers: ['> 1%', 'last 2 versions', 'not dead']
        }
      }
    ],
    '@babel/preset-react'
  ]
};
