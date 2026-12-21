const path = require('node:path');
const theme = path.resolve(__dirname, '../../app/public/wp-content/themes/fluffy-dev');
const resolve = name => require.resolve(name, { paths: [theme] });
const webpack = require(resolve('webpack'));
webpack({
  mode: 'production',
  context: theme,
  entry: path.join(__dirname, 'parking-preview.jsx'),
  output: { path: __dirname, filename: 'parking-preview.js' },
  resolve: {
    modules: [path.join(theme, 'node_modules')],
    alias: { 'booking-preview': path.join(theme, 'src/react/booking') },
  },
  module: {
    rules: [{
      test: /\.jsx?$/, exclude: /node_modules/,
      use: { loader: resolve('babel-loader'), options: {
        babelrc: false, configFile: false,
        presets: [[resolve('@babel/preset-react'), { runtime: 'automatic' }]],
      } },
    }],
  },
}, (error, stats) => {
  if (error || stats.hasErrors()) {
    console.error(error || stats.toString({ all: false, errors: true }));
    process.exitCode = 1;
  }
});
