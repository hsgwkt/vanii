import pkg from '../package.json' with { type: 'json' };
import { App } from './app/App.js';
import { route } from './app/model.js';
import { takeSharedRoute } from './app/share.js';

if (import.meta.env?.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`./sw.js?v=${pkg.version}`);
}

if (!import.meta.env?.PROD) {
  import('./app/debug.js');
}
takeSharedRoute(route);
document.body.append(App());
