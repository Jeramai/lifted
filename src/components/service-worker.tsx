'use client';

import { useEffect } from 'react';
import { workerStarted } from '@/lib/removal-job';
import { BASE_PATH } from '@/lib/site';

const RELOADED = 'lifted-isolation-reload';

function reloadOnce() {
  try {
    if (sessionStorage.getItem(RELOADED)) return;
    sessionStorage.setItem(RELOADED, '1');
  } catch {
    return;
  }
  location.reload();
}

// The worker adds the isolation headers, so the first visit runs on one thread until it takes control.
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const container = navigator.serviceWorker;
    const isolate = () => {
      if (!crossOriginIsolated && !workerStarted()) reloadOnce();
    };
    const register = () => container.register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` }).catch(() => {});
    container.addEventListener('controllerchange', isolate);
    if (container.controller) isolate();
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
    return () => {
      container.removeEventListener('controllerchange', isolate);
      window.removeEventListener('load', register);
    };
  }, []);
  return null;
}
