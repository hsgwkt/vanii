import pkg from '../package.json' with { type: 'json' };
import { App } from './app/App.js';
import { installDebug } from './app/debug.js';
import { route } from './app/model.js';
import { takeSharedRoute } from './app/share.js';

if (import.meta.env?.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`./sw.js?v=${pkg.version}`);
}

installDebug();
takeSharedRoute(route);
document.body.append(App());
