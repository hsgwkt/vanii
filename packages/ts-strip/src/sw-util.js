import { strip } from './index.js';

/**
 * .tsリクエストをJavaScriptのレスポンスに変換する
 * @param {Request} request
 * @returns {Promise<Response> | null}
 */
export function adaptTsRequest(request) {
  const url = new URL(request.url);

  if (url.pathname.endsWith('.ts')) {
    return _adaptTsRequest(request);
  }

  return null;
}

/**
 * @param {Request} request
 */
async function _adaptTsRequest(request) {
  try {
    const response = await fetch(request);

    if (!response.ok) {
      console.error('[TS Strip SW] Failed to fetch TS module:', response.status);
      return response;
    }

    // TypeScriptをJavaScriptに変換
    const tsCode = await response.text();
    const jsCode = strip(tsCode);

    return new Response(jsCode, {
      status: 200,
      statusText: 'OK',
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
        'X-TS-Stripped': 'true',
      },
    });
  } catch (error) {
    console.error('[TS Strip SW] Error transforming TS module:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(`Failed to transform TS module: ${errorMessage}`, {
      status: 500,
      statusText: 'Internal Server Error',
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
      },
    });
  }
}
