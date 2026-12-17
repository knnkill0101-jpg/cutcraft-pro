import type { NativeFetchResponse } from '../types/editor';

const pendingCallbacks = new Map<string, (res: NativeFetchResponse) => void>();

function ensureGlobalCallback(): void {
  if (!window.__cutcraftNativeCallback) {
    window.__cutcraftNativeCallback = (callbackId: string, responseJson: string) => {
      const cb = pendingCallbacks.get(callbackId);
      if (!cb) return;
      pendingCallbacks.delete(callbackId);
      try {
        const parsed = JSON.parse(responseJson) as NativeFetchResponse;
        cb(parsed);
      } catch (e) {
        cb({ ok: false, status: 0, body: '', error: String(e) });
      }
    };
  }
}

export async function nativeHttpFetch(req: {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}): Promise<NativeFetchResponse> {
  // 1. Electron Node Main Process Bridge (100% CORS-free)
  if (window.CutCraftDesktop?.aiFetch) {
    return await window.CutCraftDesktop.aiFetch(req);
  }

  // 2. Android Java HttpURLConnection Bridge (100% CORS-free)
  if (window.CutCraftAndroid?.aiFetchAsync) {
    ensureGlobalCallback();
    const id = `cb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    return await new Promise<NativeFetchResponse>((resolve) => {
      const timer = setTimeout(() => {
        pendingCallbacks.delete(id);
        resolve({ ok: false, status: 408, body: '', error: 'Android AI ağ zaman aşımı' });
      }, 45000);

      pendingCallbacks.set(id, (res) => {
        clearTimeout(timer);
        resolve(res);
      });

      window.CutCraftAndroid!.aiFetchAsync!(
        id,
        req.url,
        req.method || 'POST',
        JSON.stringify(req.headers || {}),
        req.body || ''
      );
    });
  }

  // 3. iOS Swift URLSession Bridge (100% CORS-free)
  if (window.webkit?.messageHandlers?.cutcraftAI) {
    ensureGlobalCallback();
    const id = `ios_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    return await new Promise<NativeFetchResponse>((resolve) => {
      const timer = setTimeout(() => {
        pendingCallbacks.delete(id);
        resolve({ ok: false, status: 408, body: '', error: 'iOS AI ağ zaman aşımı' });
      }, 45000);

      pendingCallbacks.set(id, (res) => {
        clearTimeout(timer);
        resolve(res);
      });

      window.webkit!.messageHandlers!.cutcraftAI!.postMessage({
        callbackId: id,
        url: req.url,
        method: req.method || 'POST',
        headers: req.headers || {},
        body: req.body || '',
      });
    });
  }

  // 4. Browser / Single-file HTML fetch fallback
  try {
    const resp = await fetch(req.url, {
      method: req.method || 'POST',
      headers: req.headers || {},
      body: req.method === 'GET' ? undefined : req.body,
    });
    const text = await resp.text();
    return {
      ok: resp.ok,
      status: resp.status,
      body: text,
      error: resp.ok ? undefined : `HTTP ${resp.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      body: '',
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
