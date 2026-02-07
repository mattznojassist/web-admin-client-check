(() => {
  'use strict';

  let latestData = null;
  let statusTimer = null;

  const API_BASE_URL = (window.CLIENT_CHECK_API_BASE_URL || '').toString().replace(/\/+$/, '');

  const statusEl = document.getElementById('status');
  const dataContainer = document.getElementById('data-container');
  const refreshBtn = document.getElementById('refreshBtn');
  const copyTextBtn = document.getElementById('copyTextBtn');
  const copyJsonBtn = document.getElementById('copyJsonBtn');
  const prepareReportBtn = document.getElementById('prepareReportBtn');
  const copyReportTextBtn = document.getElementById('copyReportTextBtn');
  const reportTextEl = document.getElementById('reportText');

  function setStatus(message, isError = false, persist = false) {
    if (!statusEl) return;
    statusEl.textContent = message || '';
    statusEl.classList.toggle('error', Boolean(isError));

    if (statusTimer) {
      clearTimeout(statusTimer);
      statusTimer = null;
    }
    if (!persist && message) {
      statusTimer = setTimeout(() => {
        statusEl.textContent = '';
        statusEl.classList.remove('error');
      }, 5000);
    }
  }

  function buildApiUrl(path) {
    if (!API_BASE_URL) {
      return path;
    }
    if (!path) return API_BASE_URL;
    if (/^https?:\/\//i.test(path)) return path;
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${API_BASE_URL}${normalizedPath}`;
  }

  function formatTimezoneOffset(offsetMinutes) {
    if (typeof offsetMinutes !== 'number') return 'unknown';
    const sign = offsetMinutes <= 0 ? '+' : '-';
    const abs = Math.abs(offsetMinutes);
    const hours = String(Math.floor(abs / 60)).padStart(2, '0');
    const minutes = String(abs % 60).padStart(2, '0');
    return `UTC${sign}${hours}:${minutes}`;
  }

  function detectBrowser(uaString) {
    const ua = uaString || '';
    let name = 'Unknown';
    let version = null;
    let engine = null;

    if (/Edg\/(\d+[\d.]*)/.test(ua)) {
      name = 'Microsoft Edge';
      version = ua.match(/Edg\/(\d+[\d.]*)/)[1];
      engine = 'Blink';
    } else if (/OPR\/(\d+[\d.]*)/.test(ua)) {
      name = 'Opera';
      version = ua.match(/OPR\/(\d+[\d.]*)/)[1];
      engine = 'Blink';
    } else if (/Chrome\/(\d+[\d.]*)/.test(ua)) {
      name = 'Chrome';
      version = ua.match(/Chrome\/(\d+[\d.]*)/)[1];
      engine = 'Blink';
    } else if (/Safari\/(\d+[\d.]*)/.test(ua) && /Version\/(\d+[\d.]*)/.test(ua)) {
      name = 'Safari';
      version = ua.match(/Version\/(\d+[\d.]*)/)[1];
      engine = 'WebKit';
    } else if (/Firefox\/(\d+[\d.]*)/.test(ua)) {
      name = 'Firefox';
      version = ua.match(/Firefox\/(\d+[\d.]*)/)[1];
      engine = 'Gecko';
    } else if (/MSIE (\d+[\d.]*)/.test(ua)) {
      name = 'Internet Explorer';
      version = ua.match(/MSIE (\d+[\d.]*)/)[1];
      engine = 'Trident';
    } else if (/Trident\/.*rv:(\d+[\d.]*)/.test(ua)) {
      name = 'Internet Explorer';
      version = ua.match(/rv:(\d+[\d.]*)/)[1];
      engine = 'Trident';
    }

    return { name, version, engine };
  }

  function detectOS(uaString) {
    const ua = uaString || '';
    let os = 'Unknown';
    let version = null;

    if (/Windows NT 10\.0/.test(ua)) {
      os = 'Windows';
      version = '10/11';
    } else if (/Windows NT 6\.3/.test(ua)) {
      os = 'Windows';
      version = '8.1';
    } else if (/Windows NT 6\.2/.test(ua)) {
      os = 'Windows';
      version = '8';
    } else if (/Windows NT 6\.1/.test(ua)) {
      os = 'Windows';
      version = '7';
    } else if (/Mac OS X (10[._]\d+[._]?\d*)/.test(ua)) {
      os = 'macOS';
      version = ua.match(/Mac OS X (10[._]\d+[._]?\d*)/)[1].replace(/_/g, '.');
    } else if (/Mac OS X/.test(ua)) {
      os = 'macOS';
    } else if (/(iPhone|iPad|iPod).*OS (\d+[._]?\d*)/.test(ua)) {
      os = 'iOS';
      version = ua.match(/OS (\d+[._]?\d*)/)[1].replace(/_/g, '.');
    } else if (/Android ([\d.]+)/.test(ua)) {
      os = 'Android';
      version = ua.match(/Android ([\d.]+)/)[1];
    } else if (/Linux/.test(ua)) {
      os = 'Linux';
    }

    return { os, version };
  }

  function collectBrowserInfo() {
    const ua = navigator.userAgent || '';
    const browser = detectBrowser(ua);
    const osInfo = detectOS(ua);
    const language = navigator.language || (navigator.languages && navigator.languages[0]) || null;
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    const offset = new Date().getTimezoneOffset();

    return {
      name: browser.name,
      version: browser.version,
      engine: browser.engine,
      os: osInfo.os,
      osVersion: osInfo.version,
      userAgent: ua,
      language,
      timezone,
      timezoneOffsetMinutes: typeof offset === 'number' ? offset : null,
    };
  }

  function collectDisplayInfo() {
    const screenObj = window.screen || {};
    const orientationObj = screenObj.orientation || {};
    const orientationType = orientationObj.type || orientationObj.mozType || orientationObj.msType || null;
    const windowOrientation = typeof window.orientation === 'number' ? window.orientation : null;
    let orientation = orientationType || null;

    if (!orientation && windowOrientation !== null) {
      orientation = Math.abs(windowOrientation) === 90 ? 'landscape' : 'portrait';
    }

    const touchPoints = (navigator.maxTouchPoints !== undefined) ? navigator.maxTouchPoints : null;
    const touchSupport = ('ontouchstart' in window) || (touchPoints && touchPoints > 0);

    return {
      screen: {
        width: screenObj.width || null,
        height: screenObj.height || null,
        colorDepth: screenObj.colorDepth || null,
      },
      viewport: {
        width: window.innerWidth || null,
        height: window.innerHeight || null,
      },
      devicePixelRatio: window.devicePixelRatio || 1,
      orientation,
      touchSupport,
      maxTouchPoints: touchPoints,
    };
  }

  function storageAvailable(type) {
    try {
      const storage = window[type];
      const testKey = '__cc_test__';
      storage.setItem(testKey, '1');
      storage.removeItem(testKey);
      return true;
    } catch (err) {
      return false;
    }
  }

  async function collectFeatureInfo() {
    const canvas = document.createElement('canvas');
    const canvasSupported = !!(canvas && canvas.getContext && canvas.getContext('2d'));

    let webglSupported = false;
    let webgl2Supported = false;
    try {
      webglSupported = !!canvas.getContext('webgl') || !!canvas.getContext('experimental-webgl');
      webgl2Supported = !!canvas.getContext('webgl2');
    } catch (_) {
      webglSupported = false;
      webgl2Supported = false;
    }

    const geolocation = {
      supported: 'geolocation' in navigator,
      permission: 'unknown',
    };

    const notifications = {
      supported: typeof Notification !== 'undefined',
      permission: typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
    };

    if (geolocation.supported && navigator.permissions && navigator.permissions.query) {
      try {
        const res = await navigator.permissions.query({ name: 'geolocation' });
        geolocation.permission = res.state || 'unknown';
      } catch (err) {
        geolocation.permission = 'unknown';
      }
    }

    return {
      cookiesEnabled: navigator.cookieEnabled,
      localStorage: storageAvailable('localStorage'),
      sessionStorage: storageAvailable('sessionStorage'),
      indexedDB: typeof indexedDB !== 'undefined',
      webgl: webglSupported,
      webgl2: webgl2Supported,
      canvas: canvasSupported,
      webrtc: typeof RTCPeerConnection !== 'undefined' || typeof webkitRTCPeerConnection !== 'undefined',
      websocket: typeof WebSocket !== 'undefined',
      serviceWorker: 'serviceWorker' in navigator,
      workers: typeof Worker !== 'undefined',
      clipboard: {
        supported: !!(navigator.clipboard && navigator.clipboard.writeText),
      },
      notifications,
      geolocation,
    };
  }

  function collectNetworkInfo() {
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
    let connectionInfo = null;

    if (connection) {
      connectionInfo = {
        effectiveType: connection.effectiveType || null,
        downlink: connection.downlink || null,
        rtt: connection.rtt || null,
        saveData: connection.saveData || false,
      };
    }

    let doNotTrack = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack || null;
    if (doNotTrack === '1' || doNotTrack === 1) doNotTrack = '1';
    else if (doNotTrack === '0' || doNotTrack === 0) doNotTrack = '0';

    return {
      online: navigator.onLine,
      doNotTrack,
      connection: connectionInfo,
    };
  }

  function collectPerformanceInfo() {
    const perf = window.performance;
    const data = {
      loadTimeMs: null,
      domContentLoadedMs: null,
      resourceCount: null,
      totalTransferSizeBytes: null,
    };

    if (!perf) return data;

    const navEntries = perf.getEntriesByType ? perf.getEntriesByType('navigation') : [];
    const nav = navEntries && navEntries.length ? navEntries[0] : null;

    if (nav) {
      data.loadTimeMs = nav.loadEventEnd ? Math.round(nav.loadEventEnd - nav.startTime) : null;
      data.domContentLoadedMs = nav.domContentLoadedEventEnd ? Math.round(nav.domContentLoadedEventEnd - nav.startTime) : null;
    } else if (perf.timing) {
      const t = perf.timing;
      data.loadTimeMs = t.loadEventEnd && t.navigationStart ? Math.round(t.loadEventEnd - t.navigationStart) : null;
      data.domContentLoadedMs = t.domContentLoadedEventEnd && t.navigationStart ? Math.round(t.domContentLoadedEventEnd - t.navigationStart) : null;
    }

    if (perf.getEntriesByType) {
      const resources = perf.getEntriesByType('resource');
      if (resources && resources.length) {
        data.resourceCount = resources.length;
        const total = resources.reduce((sum, r) => {
          if (typeof r.transferSize === 'number' && r.transferSize > 0) {
            return sum + r.transferSize;
          }
          if (typeof r.decodedBodySize === 'number' && r.decodedBodySize > 0) {
            return sum + r.decodedBodySize;
          }
          return sum;
        }, 0);
        data.totalTransferSizeBytes = total;
      } else {
        data.resourceCount = 0;
        data.totalTransferSizeBytes = 0;
      }
    }

    return data;
  }

  function collectHardwareInfo() {
    const canvas = document.createElement('canvas');
    let renderer = null;
    let vendor = null;

    try {
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
          renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
          vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
        } else {
          renderer = gl.getParameter(gl.RENDERER);
          vendor = gl.getParameter(gl.VENDOR);
        }
      }
    } catch (_) {
      renderer = null;
      vendor = null;
    }

    return {
      hardwareConcurrency: navigator.hardwareConcurrency || null,
      deviceMemory: navigator.deviceMemory || null,
      gpu: renderer || vendor ? { renderer, vendor } : null,
    };
  }

  async function collectAllInfo() {
    const [features] = await Promise.all([
      collectFeatureInfo(),
    ]);

    return {
      collectedAt: new Date().toISOString(),
      browser: collectBrowserInfo(),
      display: collectDisplayInfo(),
      features,
      network: collectNetworkInfo(),
      performance: collectPerformanceInfo(),
      hardware: collectHardwareInfo(),
    };
  }

  function buildClientInfoPayload() {
    if (!latestData) return null;
    const { collectedAt, browser, display, features, network, performance, hardware } = latestData;
    return { collectedAt, browser, display, features, network, performance, hardware };
  }

  function renderSection(title, rows) {
    const section = document.createElement('section');
    const heading = document.createElement('h2');
    heading.textContent = title;
    section.appendChild(heading);

    const table = document.createElement('table');
    table.className = 'table';

    rows.forEach((row) => {
      if (!row) return;
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.textContent = row.label;
      const td = document.createElement('td');
      td.textContent = row.value;
      tr.appendChild(th);
      tr.appendChild(td);
      table.appendChild(tr);
    });

    section.appendChild(table);
    return section;
  }

  function humanBool(val) {
    if (val === null || val === undefined) return 'unknown';
    return val ? 'Yes' : 'No';
  }

  function humanBytes(bytes) {
    if (bytes === null || bytes === undefined) return 'unknown';
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / Math.pow(1024, i);
    return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[i]}`;
  }

  function renderData(data) {
    if (!dataContainer) return;
    dataContainer.innerHTML = '';

    const tzOffset = formatTimezoneOffset(data.browser.timezoneOffsetMinutes);
    dataContainer.appendChild(renderSection('Browser & Platform', [
      { label: 'Browser', value: data.browser.name + (data.browser.version ? ` ${data.browser.version}` : '') },
      { label: 'Rendering Engine', value: data.browser.engine || 'unknown' },
      { label: 'Operating System', value: data.browser.os + (data.browser.osVersion ? ` ${data.browser.osVersion}` : '') },
      { label: 'Language / Locale', value: data.browser.language || 'unknown' },
      { label: 'Timezone', value: `${data.browser.timezone || 'unknown'} (${tzOffset})` },
      { label: 'User Agent', value: data.browser.userAgent || 'unknown' },
    ]));

    const d = data.display;
    dataContainer.appendChild(renderSection('Display & Viewport', [
      { label: 'Screen Resolution', value: d.screen.width && d.screen.height ? `${d.screen.width} x ${d.screen.height}` : 'unknown' },
      { label: 'Color Depth', value: d.screen.colorDepth ? `${d.screen.colorDepth}-bit` : 'unknown' },
      { label: 'Viewport', value: d.viewport.width && d.viewport.height ? `${d.viewport.width} x ${d.viewport.height}` : 'unknown' },
      { label: 'Device Pixel Ratio', value: d.devicePixelRatio || 1 },
      { label: 'Orientation', value: d.orientation || 'unknown' },
      { label: 'Touch Support', value: `${humanBool(d.touchSupport)}${typeof d.maxTouchPoints === 'number' ? ` (${d.maxTouchPoints} touch point${d.maxTouchPoints === 1 ? '' : 's'})` : ''}` },
    ]));

    const f = data.features;
    dataContainer.appendChild(renderSection('Features & APIs', [
      { label: 'Cookies Enabled', value: humanBool(f.cookiesEnabled) },
      { label: 'localStorage', value: humanBool(f.localStorage) },
      { label: 'sessionStorage', value: humanBool(f.sessionStorage) },
      { label: 'IndexedDB', value: humanBool(f.indexedDB) },
      { label: 'Canvas', value: humanBool(f.canvas) },
      { label: 'WebGL', value: humanBool(f.webgl) },
      { label: 'WebGL2', value: humanBool(f.webgl2) },
      { label: 'WebRTC', value: humanBool(f.webrtc) },
      { label: 'WebSocket', value: humanBool(f.websocket) },
      { label: 'Service Worker', value: humanBool(f.serviceWorker) },
      { label: 'Web Workers', value: humanBool(f.workers) },
      { label: 'Clipboard API', value: humanBool(f.clipboard && f.clipboard.supported) },
      { label: 'Notifications', value: f.notifications.supported ? `Supported (permission: ${f.notifications.permission})` : 'Unsupported' },
      { label: 'Geolocation', value: f.geolocation.supported ? `Supported (permission: ${f.geolocation.permission})` : 'Unsupported' },
    ]));

    const n = data.network;
    dataContainer.appendChild(renderSection('Network (client-side)', [
      { label: 'Online', value: humanBool(n.online) },
      { label: 'Do Not Track', value: n.doNotTrack === null ? 'unspecified' : (n.doNotTrack === '1' ? 'Enabled' : 'Disabled') },
      { label: 'Connection', value: n.connection ? `Type: ${n.connection.effectiveType || 'unknown'}, Downlink: ${n.connection.downlink || 'unknown'} Mbps, RTT: ${n.connection.rtt || 'unknown'} ms, Save-Data: ${humanBool(n.connection.saveData)}` : 'unsupported' },
    ]));

    const p = data.performance;
    dataContainer.appendChild(renderSection('Performance (client-observed)', [
      { label: 'Page Load Time', value: p.loadTimeMs !== null ? `${p.loadTimeMs} ms` : 'unknown' },
      { label: 'DOMContentLoaded', value: p.domContentLoadedMs !== null ? `${p.domContentLoadedMs} ms` : 'unknown' },
      { label: 'Resource Count', value: p.resourceCount !== null ? String(p.resourceCount) : 'unknown' },
      { label: 'Total Transfer Size', value: p.totalTransferSizeBytes !== null ? humanBytes(p.totalTransferSizeBytes) : 'unknown' },
    ]));

    const h = data.hardware;
    dataContainer.appendChild(renderSection('Hardware (best-effort)', [
      { label: 'CPU Threads (hardwareConcurrency)', value: h.hardwareConcurrency || 'unknown' },
      { label: 'Device Memory (GB)', value: h.deviceMemory || 'unknown' },
      { label: 'GPU Renderer', value: h.gpu ? `${h.gpu.renderer || 'unknown'}${h.gpu.vendor ? ` (${h.gpu.vendor})` : ''}` : 'unknown' },
    ]));
  }

  function formatTextSummary(data) {
    const lines = [];
    const tzOffset = formatTimezoneOffset(data.browser.timezoneOffsetMinutes);

    lines.push('Browser & Platform');
    lines.push(`- Browser: ${data.browser.name}${data.browser.version ? ' ' + data.browser.version : ''}`);
    lines.push(`- Engine: ${data.browser.engine || 'unknown'}`);
    lines.push(`- OS: ${data.browser.os}${data.browser.osVersion ? ' ' + data.browser.osVersion : ''}`);
    lines.push(`- Language: ${data.browser.language || 'unknown'}`);
    lines.push(`- Timezone: ${data.browser.timezone || 'unknown'} (${tzOffset})`);
    lines.push(`- User Agent: ${data.browser.userAgent || 'unknown'}`);

    lines.push('\nDisplay & Viewport');
    const d = data.display;
    lines.push(`- Screen: ${d.screen.width && d.screen.height ? `${d.screen.width} x ${d.screen.height}` : 'unknown'}`);
    lines.push(`- Color Depth: ${d.screen.colorDepth || 'unknown'}`);
    lines.push(`- Viewport: ${d.viewport.width && d.viewport.height ? `${d.viewport.width} x ${d.viewport.height}` : 'unknown'}`);
    lines.push(`- Device Pixel Ratio: ${d.devicePixelRatio || 'unknown'}`);
    lines.push(`- Orientation: ${d.orientation || 'unknown'}`);
    lines.push(`- Touch Support: ${humanBool(d.touchSupport)}${typeof d.maxTouchPoints === 'number' ? ` (${d.maxTouchPoints} point${d.maxTouchPoints === 1 ? '' : 's'})` : ''}`);

    const f = data.features;
    lines.push('\nFeatures & APIs');
    lines.push(`- Cookies Enabled: ${humanBool(f.cookiesEnabled)}`);
    lines.push(`- localStorage: ${humanBool(f.localStorage)}`);
    lines.push(`- sessionStorage: ${humanBool(f.sessionStorage)}`);
    lines.push(`- IndexedDB: ${humanBool(f.indexedDB)}`);
    lines.push(`- Canvas: ${humanBool(f.canvas)}`);
    lines.push(`- WebGL: ${humanBool(f.webgl)} | WebGL2: ${humanBool(f.webgl2)}`);
    lines.push(`- WebRTC: ${humanBool(f.webrtc)}`);
    lines.push(`- WebSocket: ${humanBool(f.websocket)}`);
    lines.push(`- Service Worker: ${humanBool(f.serviceWorker)}`);
    lines.push(`- Web Workers: ${humanBool(f.workers)}`);
    lines.push(`- Clipboard API: ${humanBool(f.clipboard && f.clipboard.supported)}`);
    lines.push(`- Notifications: ${f.notifications.supported ? `permission=${f.notifications.permission}` : 'unsupported'}`);
    lines.push(`- Geolocation: ${f.geolocation.supported ? `permission=${f.geolocation.permission}` : 'unsupported'}`);

    const n = data.network;
    lines.push('\nNetwork (client-side)');
    lines.push(`- Online: ${humanBool(n.online)}`);
    lines.push(`- Do Not Track: ${n.doNotTrack === null ? 'unspecified' : (n.doNotTrack === '1' ? 'enabled' : 'disabled')}`);
    if (n.connection) {
      lines.push(`- Connection: type=${n.connection.effectiveType || 'unknown'}, downlink=${n.connection.downlink || 'unknown'} Mbps, rtt=${n.connection.rtt || 'unknown'} ms, saveData=${humanBool(n.connection.saveData)}`);
    } else {
      lines.push('- Connection: unsupported');
    }

    const p = data.performance;
    lines.push('\nPerformance (client-observed)');
    lines.push(`- Page Load Time: ${p.loadTimeMs !== null ? `${p.loadTimeMs} ms` : 'unknown'}`);
    lines.push(`- DOMContentLoaded: ${p.domContentLoadedMs !== null ? `${p.domContentLoadedMs} ms` : 'unknown'}`);
    lines.push(`- Resource Count: ${p.resourceCount !== null ? p.resourceCount : 'unknown'}`);
    lines.push(`- Total Transfer Size: ${p.totalTransferSizeBytes !== null ? humanBytes(p.totalTransferSizeBytes) : 'unknown'}`);

    const h = data.hardware;
    lines.push('\nHardware (best-effort)');
    lines.push(`- Hardware Concurrency: ${h.hardwareConcurrency || 'unknown'}`);
    lines.push(`- Device Memory (GB): ${h.deviceMemory || 'unknown'}`);
    lines.push(`- GPU: ${h.gpu ? `${h.gpu.renderer || 'unknown'}${h.gpu.vendor ? ` (${h.gpu.vendor})` : ''}` : 'unknown'}`);

    return lines.join('\n');
  }

  async function copyTextSummary() {
    if (!latestData) {
      setStatus('No data to copy yet.', true);
      return;
    }
    if (!(navigator.clipboard && navigator.clipboard.writeText)) {
      setStatus('Clipboard API is unavailable. Copy manually.', true, true);
      return;
    }
    try {
      await navigator.clipboard.writeText(formatTextSummary(latestData));
      setStatus('Copied text summary to clipboard.');
    } catch (err) {
      setStatus(`Copy failed: ${err.message}`, true, true);
    }
  }

  async function copyJson() {
    if (!latestData) {
      setStatus('No data to copy yet.', true);
      return;
    }
    if (!(navigator.clipboard && navigator.clipboard.writeText)) {
      setStatus('Clipboard API is unavailable. Copy manually.', true, true);
      return;
    }
    try {
      await navigator.clipboard.writeText(JSON.stringify(latestData, null, 2));
      setStatus('Copied JSON to clipboard.');
    } catch (err) {
      setStatus(`Copy failed: ${err.message}`, true, true);
    }
  }

  async function prepareReport() {
    if (!reportTextEl) return;

    if (!latestData) {
      await refreshData();
    }

    const clientInfo = buildClientInfoPayload();
    if (!clientInfo) {
      setStatus('No client info available to send yet.', true, true);
      return;
    }

    const payload = { clientInfo };
    setStatus('Preparing report via backend...');

    try {
      const res = await fetch(buildApiUrl('/api/report/compile'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let message = `Report request failed (${res.status})`;
        try {
          const errBody = await res.json();
          if (errBody && errBody.message) {
            message = errBody.message;
          }
        } catch (_) {
          // ignore parse errors
        }
        reportTextEl.value = `Error: ${message}`;
        setStatus(message, true, true);
        return;
      }

      let result = null;
      try {
        result = await res.json();
      } catch (_) {
        result = null;
      }

      if (result && result.text) {
        reportTextEl.value = result.text;
      } else if (result) {
        reportTextEl.value = JSON.stringify(result, null, 2);
      } else {
        reportTextEl.value = 'Report prepared, but no response body was returned.';
      }

      setStatus('Report prepared via backend.');
    } catch (err) {
      console.error('Report preparation failed', err);
      const message = 'Backend unavailable; could not prepare report. Static copy buttons still work offline.';
      reportTextEl.value = message;
      setStatus(message, true, true);
    }
  }

  async function copyReportText() {
    if (!reportTextEl) return;
    const text = (reportTextEl.value || '').trim();
    if (!text) {
      setStatus('No report text to copy yet.', true);
      return;
    }
    if (!(navigator.clipboard && navigator.clipboard.writeText)) {
      setStatus('Clipboard API is unavailable. Copy manually.', true, true);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied report text to clipboard.');
    } catch (err) {
      setStatus(`Copy failed: ${err.message}`, true, true);
    }
  }

  async function refreshData() {
    setStatus('Collecting data...');
    try {
      const data = await collectAllInfo();
      latestData = data;
      renderData(data);
      setStatus(`Last updated: ${new Date().toLocaleString()}`);
      return data;
    } catch (err) {
      console.error(err);
      setStatus('Failed to collect data.', true, true);
      return null;
    }
  }

  function init() {
    refreshBtn?.addEventListener('click', refreshData);
    copyTextBtn?.addEventListener('click', copyTextSummary);
    copyJsonBtn?.addEventListener('click', copyJson);
    prepareReportBtn?.addEventListener('click', prepareReport);
    copyReportTextBtn?.addEventListener('click', copyReportText);

    // Collect after full load for more complete performance timings.
    if (document.readyState === 'complete') {
      refreshData();
    } else {
      window.addEventListener('load', refreshData, { once: true });
    }
  }

  init();
})();
