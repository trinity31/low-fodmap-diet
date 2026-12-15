import {defineConfig} from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: 'low-fodmap-diet',
  permissions: [],
  navigationBar: {withBackButton: true, withHomeButton: false, withTitle: true, theme: 'light'},
  webView: {bounces: false, overScrollMode: 'never', allowsBackForwardNavigationGestures: false},
  webBundleDir: 'dist',
});
