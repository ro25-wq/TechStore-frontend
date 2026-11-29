module.exports = function (config) {
  config.set({
    frameworks: ['jasmine', 'webpack'],
    files: [{ pattern: 'src/**/*.spec.jsx', watched: false }],
    preprocessors: { 'src/**/*.spec.jsx': ['webpack'] },
    webpack: {
      mode: 'development',
      output: { path: require('path').resolve(__dirname, '.karma-build') },
      devtool: false,
      module: {
        rules: [
          {
            resourceQuery: /coverage-baseline/,
            enforce: 'post',
            use: require.resolve('./src/test/coverage-baseline.cjs'),
          },
          {
            test: /\.jsx?$/,
            exclude: /node_modules/,
            use: {
              loader: 'babel-loader',
              options: {
                presets: [
                  ['@babel/preset-env', { targets: { chrome: '100' } }],
                  ['@babel/preset-react', { runtime: 'automatic' }],
                ],
                plugins: [['istanbul', { exclude: ['**/*.spec.jsx', 'src/test/**'] }]],
              },
            },
          },
          { test: /\.m?js$/, resolve: { fullySpecified: false } },
          { test: /\.css$/, use: ['style-loader', 'css-loader'] },
          { test: /\.(png|jpe?g|svg|mp4)$/, type: 'asset/resource' },
        ],
      },
      resolve: { extensions: ['.js', '.jsx'] },
    },
    reporters: ['spec', 'coverage'],
    coverageReporter: {
      dir: 'coverage',
      check: { global: { statements: 60, branches: 60, functions: 60, lines: 60 } },
      reporters: [{ type: 'html' }, { type: 'json' }, { type: 'text-summary' }],
    },
    browsers: ['ChromeHeadless'],
    singleRun: true,
  })
}