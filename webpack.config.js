const fs = require('fs');
const ejs = require('ejs');
const path = require('path');
const webpack = require('webpack');

const { VueLoaderPlugin } = require('vue-loader');
const CopyPlugin = require('copy-webpack-plugin');

const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const ProgressBarPlugin = require('progress-bar-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');

const { buildManifest } = require('./scripts/lib/build-manifest');
const { parseLocaleConfig } = require('./scripts/lib/parse-locale-config');

/**
 * The English messages, whose placeholder order every locale is numbered by.
 */
const englishMessages = () =>
  parseLocaleConfig(
    fs.readFileSync(
      path.join(__dirname, 'src/assets/_locales/en.config'),
      'utf8'
    )
  ).messages;
const { SRC_DIR, packageDirs } = require('./scripts/lib/src-packages');

const isPreview = process.env.STYLEBOT_PREVIEW === '1';
const getOutputPath = () =>
  isPreview ? `${__dirname}/preview-dist` : `${__dirname}/dist`;

// Webpack 4 never empties the output folder, so files from an older build
// would otherwise remain in the extension package.
if (process.env.NODE_ENV === 'production') {
  fs.rmSync(getOutputPath(), { recursive: true, force: true });
}

// Writes a marker once every compiler has built successfully, so tools like
// scripts/launch-chrome.mjs never see it before manifest.json exists.
const compilersDone = {};

class WriteBuildMarkerPlugin {
  constructor(compilerKey) {
    this.compilerKey = compilerKey;
  }

  apply(compiler) {
    compilersDone[this.compilerKey] = false;

    compiler.hooks.done.tap('WriteBuildMarkerPlugin', stats => {
      if (stats.hasErrors()) {
        return;
      }

      compilersDone[this.compilerKey] = true;

      if (!Object.values(compilersDone).every(Boolean)) {
        return;
      }

      fs.writeFileSync(
        path.join(getOutputPath(), '.build-complete'),
        String(Date.now())
      );
    });
  }
}

const config = {
  stats: 'errors-only',
  mode: process.env.NODE_ENV,
  context: `${__dirname}/src`,
  // Inline sourcemaps in production bloat every content script (see #890).
  devtool: process.env.NODE_ENV === 'production' ? false : 'inline-source-map',

  optimization: {
    // On in development too (webpack enables it only in production), so a
    // side-effect-only import missing from package.json breaks in dev:chrome.
    sideEffects: true,
    minimize: process.env.NODE_ENV === 'production',
    minimizer: [
      new TerserPlugin({
        parallel: true,
        terserOptions: {
          ecma: 6,
          output: {
            ascii_only: true,
          },
        },
      }),
    ],
  },

  output: {
    publicPath: '/',
    filename: '[name].js',
    path: getOutputPath(),
  },

  resolve: {
    extensions: ['.ts', '.js', '.vue'],
    alias: Object.fromEntries(
      Object.entries(packageDirs()).map(([name, dir]) => [
        `@stylebot/${name}`,
        path.join(SRC_DIR, dir, 'index'),
      ])
    ),
  },

  module: {
    rules: [
      {
        test: /\.vue$/,
        loader: 'vue-loader',
      },
      {
        resourceQuery: /type=style/,
        sideEffects: true,
      },
      {
        test: /\.ts$/,
        loader: 'ts-loader',
        exclude: [/node_modules/, shikiModule],
        options: {
          transpileOnly: true,
          appendTsSuffixTo: [/\.vue$/],
        },
      },
      {
        test: /\.((c|sa|sc)ss)$/i,
        use: [
          MiniCssExtractPlugin.loader,
          {
            loader: 'css-loader',
            options: { importLoaders: 2 },
          },
          {
            loader: 'postcss-loader',
            options: {
              plugins: () => [
                require('cssnano')({
                  preset: 'default',
                }),
                require('postcss-rem-to-pixel')({
                  propList: ['*'],
                  // The iPhone menu's rems follow the system's text size.
                  selectorBlackList: ['.popup--iphone'],
                }),
              ],
            },
          },
          {
            loader: 'sass-loader',
            options: {
              prependData: `@import "mixins";`,
              sassOptions: {
                includePaths: [path.resolve(__dirname, 'src/ui/scss')],
              },
            },
          },
        ],
      },
    ],
  },

  plugins: [
    new ProgressBarPlugin(),
    new WriteBuildMarkerPlugin('client'),
    new VueLoaderPlugin(),
    new MiniCssExtractPlugin({
      filename: '[name].css',
    }),
    new CopyPlugin({
      patterns: [
        {
          from: 'assets/icon/*.png',
          to: 'img/[name].[ext]',
        },
        {
          from: 'assets/fonts',
          to: 'fonts',
        },
        {
          from: 'features/google-fonts/fonts.json',
          to: 'google-fonts/fonts.json',
        },
        {
          from: 'apps/options/index.html',
          to: 'options.html',
          transform: transformHtml,
        },
        {
          from: 'apps/popup/index.html',
          to: 'popup/index.html',
          transform: transformHtml,
        },
        {
          from: 'apps/code-editor/index.html',
          to: 'code-editor/iframe/index.html',
          transform: transformHtml,
        },
        {
          from: 'apps/code-editor/theme-init.js',
          to: 'code-editor/iframe/theme-init.js',
        },
        {
          from: 'apps/code-editor/editor.css',
          to: 'code-editor/iframe/editor.css',
        },
        {
          from: 'assets/_locales/*.config',
          to: '_locales/[name]/messages.json',

          transform: raw => {
            const { messages } = parseLocaleConfig(
              raw.toString(),
              englishMessages()
            );

            return JSON.stringify(messages, null, 2);
          },
        },
        {
          from: 'assets/manifest/manifest.json',
          to: 'manifest.json',

          transform: () =>
            JSON.stringify(
              buildManifest({
                nodeEnv: process.env.NODE_ENV,
                preview: isPreview,
                store: process.env.STYLEBOT_STORE,
              }),
              null,
              2
            ),
        },
      ],
    }),
  ],
};

if (config.mode === 'production') {
  config.plugins = (config.plugins || []).concat([
    new webpack.DefinePlugin({
      'process.env': {
        NODE_ENV: '"production"',
      },
    }),
  ]);
}

function transformHtml(content) {
  return ejs.render(content.toString(), {
    ...process.env,
  });
}

const backgroundPageConfig = {
  ...config,
  entry: {
    'background/index': './apps/background/index.ts',
  },
  plugins: [
    new WriteBuildMarkerPlugin('background'),
    new webpack.DefinePlugin({
      global: 'this',
    }),
  ],
};

const clientConfig = {
  ...config,
  entry: {
    'popup/index': './apps/popup/index.ts',
    'editor/index': './apps/editor/content-script.ts',
    'editor/app': './apps/editor/app.ts',
    options: './apps/options/index.ts',
    'inject-css/index': './apps/content/content-script.ts',
    'code-editor/iframe/index': './apps/code-editor/index.ts',
  },
  // Webpack's `global` shim falls back to `new Function` in the bundles loaded
  // with import(), which a strict page CSP blocks and reports as an issue.
  node: { global: false },
  plugins: [
    ...config.plugins,
    new webpack.DefinePlugin({
      global: 'globalThis',
    }),
  ],
};

module.exports = [backgroundPageConfig, clientConfig];
