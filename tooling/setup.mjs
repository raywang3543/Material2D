import { manage, stale } from './profiles.mjs';

const inputs = ['src', 'index.html', 'public', 'vite.config.js', 'web.mjs'];

export function setup(mode, name = 'build') {
  manage(mode, {
    script: 'internal:' + name,
    stale: () => stale('dist/index.html', inputs),
    dev: name === 'client:pack',
  });
}

if (import.meta.main) setup(process.argv[2], process.argv[3]);
