/** @import { Plugin } from "vite" */
import { defineConfig } from 'vite';
import { eliiSource } from 'elii/vite';

/** `data-vite-remove` を削除し、`data-vite-unwrap` を中身だけに展開する */
/**
 * @returns {Plugin}
 */
function viteHtmlFlags() {
  return {
    name: 'vite-html-flags',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replace(/<([a-zA-Z][\w-]*)\b[^>]*\bdata-vite-remove\b[^>]*>[\s\S]*?<\/\1>/g, '')
          .replace(/<([a-zA-Z][\w-]*)\b[^>]*\bdata-vite-unwrap\b[^>]*>([\s\S]*?)<\/\1>/g, '$2');
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [viteHtmlFlags(), eliiSource()],
  server: {
    port: 5174,
    open: false,
  },
});
