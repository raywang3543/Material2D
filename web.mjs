import { setup } from './tooling/setup.mjs';

// The dev client, Vite and MCP links must agree even when Vite isn't installed.
export const host = '127.0.0.1';
export const devPort = 7009;
export const previewPort = 7010;

export function ensureBuild() {
  setup('prepare');
}
