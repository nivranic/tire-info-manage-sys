/** Automated accessibility checks against a production Web build and a private loopback API. */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const project = resolve(import.meta.dirname, '..');
const artifacts = join(project, '.artifacts');
const require = createRequire(import.meta.url);
const axeVersion = '4.14.1';
const axeTags = ['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa', 'best-practice'];
const timeoutMs = 15000;
const navLabels = ['首页', '查询', '车型', '车库', '对比', '关注', '来源'];
const account = 'dialog.account-dialog:modal';
const accountEntry = 'button[aria-label="打开本机账户，登录或注册"]';
const registration = 'dialog.account-dialog .account-form-switch button[aria-pressed="true"]';
const offline = 'dialog[aria-labelledby="offline-library-title"]:modal';
const usage = `Usage: node scripts/wcag_core_flows_web_qa.mjs --chrome <Chrome, Chromium or Edge executable> --output .artifacts/<new-slot> [--origin http://127.0.0.1:3000] [--browser-zoom] [--su7-fixture]
Requires Node 22.12+, axe-core ${axeVersion}, a running production Web build and an isolated loopback fixture API.
Starts an isolated headless Chromium process, with a fresh profile under the new output directory.
--browser-zoom uses 200% page zoom through the browser's Settings page.
--su7-fixture adds keyboard checks for a synthetic login error and byte-pinned SU7 evidence. Requires --browser-zoom and scripts/su7_candidate_qa.py.
Writes result.json and exits 1 when a check or execution fails. The default checks perform no login, account registration, or live source query.`;

class AuditError extends Error {}

function ensure(condition, code) {
  if (!condition) throw new AuditError(code);
}

async function until(read, code, waitMs = timeoutMs) {
  const deadline = Date.now() + waitMs;
  do {
    const result = await read();
    if (result) return result;
    await delay(80);
  } while (Date.now() < deadline);
  throw new AuditError(code);
}

async function startChromium(executable, output) {
  const profile = join(output, 'profile');
  await mkdir(profile);
  const child = spawn(executable, [
    '--headless', '--user-data-dir=' + profile, '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-breakpad', '--disable-crash-reporter',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', 'about:blank',
  ], { cwd: output, windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  let browserPort;
  let failed = false;
  const finished = new Promise(resolveExit => {
    child.once('error', () => { failed = true; resolveExit(); });
    child.once('exit', resolveExit);
  });
  let startupTail = '';
  child.stderr.setEncoding('utf8').on('data', chunk => {
    // Some Chromium distributions report the endpoint only on stderr.
    startupTail = (startupTail + chunk).slice(-4096);
    browserPort ??= Number(startupTail.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\/devtools\/browser\//)?.[1]) || undefined;
  });
  return {
    async endpoint() {
      const port = await until(async () => {
        ensure(!failed && child.exitCode === null && child.signalCode === null, 'chromium_exited_before_cdp');
        if (browserPort) return browserPort;
        try {
          const firstLine = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0];
          return Number(firstLine);
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
          return 0;
        }
      }, 'chromium_cdp_start_timeout');
      ensure(Number.isInteger(port) && port >= 1024 && port <= 65535, 'chromium_cdp_port_invalid');
      const target = await until(async () => {
        const response = await fetch(`http://127.0.0.1:${port}/json/list`, {
          signal: AbortSignal.timeout(2000),
        }).catch(() => null);
        if (!response?.ok) return false;
        return (await response.json()).find(item => item.type === 'page' && item.url === 'about:blank');
      }, 'chromium_cdp_targets_unavailable');
      ensure(target?.webSocketDebuggerUrl, 'chromium_qa_tab_not_found');
      const endpoint = new URL(target.webSocketDebuggerUrl);
      ensure(endpoint.protocol === 'ws:' && endpoint.hostname === '127.0.0.1' && Number(endpoint.port) === port
        && !endpoint.username && !endpoint.password && endpoint.pathname.startsWith('/devtools/page/'),
      'chromium_cdp_target_invalid');
      return endpoint;
    },
    async close() {
      if (await Promise.race([finished.then(() => true), delay(3000, false)])) return true;
      child.kill();
      return Promise.race([finished.then(() => true), delay(3000, false)]);
    },
  };
}

async function connect(endpoint) {
  const socket = new WebSocket(endpoint);
  const pending = new Map();
  let sequence = 0;
  try {
    await until(() => socket.readyState >= WebSocket.OPEN, 'cdp_socket_open_timeout');
    ensure(socket.readyState === WebSocket.OPEN, 'cdp_socket_open_failed');
  } catch (error) {
    socket.close();
    throw error;
  }
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timer);
    if (message.error) request.reject(new AuditError(`cdp_rejected_${request.method}`));
    else request.resolve(message.result);
  });
  socket.addEventListener('close', () => {
    for (const request of pending.values()) {
      clearTimeout(request.timer);
      request.reject(new AuditError('cdp_socket_closed'));
    }
    pending.clear();
  });
  function call(method, params = {}) {
    ensure(socket.readyState === WebSocket.OPEN, 'cdp_socket_unavailable');
    const id = ++sequence;
    return new Promise((resolveReply, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new AuditError(`cdp_timeout_${method}`));
      }, timeoutMs);
      pending.set(id, { method, resolve: resolveReply, reject, timer });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  return {
    call,
    async evaluate(expression) {
      const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      ensure(!result.exceptionDetails, 'browser_evaluation_failed');
      return result.result.value;
    },
    close: () => socket.close(),
  };
}

async function key(cdp, key, windowsVirtualKeyCode, modifiers = 0) {
  const fields = { key, code: key, windowsVirtualKeyCode, modifiers };
  await cdp.call('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...fields });
  await cdp.call('Input.dispatchKeyEvent', { type: 'keyUp', ...fields });
}

function pageFunction(cdp, fn, ...args) {
  return cdp.evaluate(`(${fn})(${args.map(arg => JSON.stringify(arg)).join(',')})`);
}

function checkVisible(selector, text) {
  return [...document.querySelectorAll(selector)].some(node =>
    node.getClientRects().length > 0 && getComputedStyle(node).visibility === 'visible'
      && (!text || node.textContent.trim() === text));
}

function openControl(selector, text) {
  const node = [...document.querySelectorAll(selector)].find(candidate =>
    candidate.getClientRects().length > 0 && getComputedStyle(candidate).visibility === 'visible'
      && !candidate.disabled && (!text || candidate.textContent.trim() === text));
  if (!node) return false;
  node.focus({ preventScroll: true });
  node.click();
  return true;
}

async function go(cdp, origin, view) {
  const url = `${origin}/#/${view}`;
  const response = await cdp.call('Page.navigate', { url });
  ensure(!response.errorText, 'web_navigation_failed');
  const heading = { query: '从规格出发，让证据说话。', vehicles: '车型适配', garage: '我的车库' }[view];
  await until(() => pageFunction(cdp, (origin, heading) => location.origin === origin
    && document.readyState === 'complete'
    && document.querySelector('.page-heading h1')?.textContent.trim() === heading
    && document.querySelector('.connection.connected')?.textContent.trim() === 'API 已连接',
  origin, heading), `web_${view}_not_ready`);
  if (view === 'vehicles') {
    await until(() => cdp.evaluate('Boolean(document.querySelector(".vehicle-query-panel h2")) && !document.querySelector(".vehicle-query-panel .run-loading")'), 'vehicle_catalog_loading');
    ensure(!await cdp.evaluate('Boolean(document.querySelector(".vehicle-query-panel [role=alert]"))'),
      'vehicle_catalog_unavailable');
  }
  if (view === 'garage') {
    await until(() => cdp.evaluate('Boolean(document.querySelector(".vehicle-query-panel h2")) && !document.querySelector(".vehicle-query-panel .quality-empty[role=status]")'), 'garage_not_ready');
    ensure(!await cdp.evaluate('Boolean(document.querySelector(".vehicle-query-panel [role=alert]"))'), 'garage_unavailable');
  }
}

async function openState(cdp, origin, state) {
  await go(cdp, origin, ['vehicles', 'garage'].includes(state) ? state : 'query');
  if (state === 'offline_library') {
    ensure(await pageFunction(cdp, openControl, 'button', '设备离线资料库'), 'offline_library_entry_missing');
    await until(() => pageFunction(cdp, checkVisible, offline), 'offline_library_not_visible');
    await until(() => cdp.evaluate('Boolean(document.querySelector(".offline-storage-status"))'), 'offline_storage_not_ready');
  }
  if (state === 'account' || state === 'registration') {
    ensure(await pageFunction(cdp, openControl, accountEntry), 'anonymous_account_entry_missing');
    await until(() => pageFunction(cdp, checkVisible, account), 'account_dialog_not_visible');
  }
  if (state === 'registration') {
    ensure(await pageFunction(cdp, openControl, `${account} .account-form-switch button`, '注册新账户'), 'registration_toggle_missing');
    await until(() => pageFunction(cdp, checkVisible, registration, '注册新账户'), 'registration_form_not_visible');
    ensure(await pageFunction(cdp, checkVisible, `${account} input[autocomplete="new-password"]`), 'new_password_field_missing');
  }
}

async function dismissDialog(cdp) {
  if (await cdp.evaluate('Boolean(document.querySelector("dialog:modal"))')) {
    await key(cdp, 'Escape', 27);
    await until(() => cdp.evaluate('!document.querySelector("dialog:modal")'), 'dialog_remains_open');
  }
}

async function scan(cdp, axeSource) {
  if (await cdp.evaluate('typeof globalThis.axe === "undefined"')) await cdp.evaluate(axeSource);
  const receipt = await pageFunction(cdp, async tags => {
    const result = await globalThis.axe.run({ runOnly: { type: 'tag', values: tags } });
    const summarize = rows => rows.map(rule => ({ id: rule.id, impact: rule.impact, nodes: rule.nodes.length }));
    return {
      version: result.testEngine.version,
      rulesPassed: result.passes.length,
      violations: summarize(result.violations),
      incomplete: summarize(result.incomplete),
    };
  }, axeTags);
  ensure(receipt.version === axeVersion, 'axe_engine_version_mismatch');
  return { passed: receipt.violations.length === 0, ...receipt };
}

async function keyboardReach(cdp) {
  const seen = new Set();
  await cdp.evaluate('globalThis.tireQaTabOrder = { elements: new WeakMap(), next: 1 }');
  const reached = { nav: new Set(), research: false, command: false };
  let earlyCycle = false;
  for (let step = 0; step < 90; step++) {
    await key(cdp, 'Tab', 9);
    const active = await pageFunction(cdp, () => {
      const node = document.activeElement;
      if (!node || node === document.body || node === document.documentElement) return null;
      const trace = globalThis.tireQaTabOrder;
      if (!trace.elements.has(node)) trace.elements.set(node, trace.next++);
      const nav = [...document.querySelectorAll('nav[aria-label="主导航"] button')];
      return {
        id: trace.elements.get(node), nav: nav.indexOf(node),
        research: node.matches('button.sidebar-foot'),
        command: node.getAttribute('aria-label') === '打开命令面板',
      };
    });
    if (!active) continue;
    if (seen.has(active.id) && (reached.nav.size !== navLabels.length || !reached.research || !reached.command)) earlyCycle = true;
    seen.add(active.id);
    if (active.nav >= 0) reached.nav.add(active.nav);
    reached.research ||= active.research;
    reached.command ||= active.command;
  }
  await cdp.evaluate('delete globalThis.tireQaTabOrder');
  return {
    passed: !earlyCycle && reached.nav.size === navLabels.length && reached.research && reached.command,
    keypresses: 90, uniqueFocused: seen.size, navReached: reached.nav.size,
    researchReached: reached.research, commandReached: reached.command, earlyCycle,
  };
}

async function modalFocus(cdp) {
  let internal = 0;
  let outsideControl = 0;
  let other = 0;
  for (const modifiers of [0, 8]) {
    for (let step = 0; step < 12; step++) {
      await key(cdp, 'Tab', 9, modifiers);
      const destination = await pageFunction(cdp, selector => {
        const dialog = document.querySelector(selector);
        const focused = document.activeElement;
        if (!dialog || !focused) return 'other';
        if (dialog.contains(focused) && focused !== dialog) return 'internal';
        if ([dialog, document.body, document.documentElement].includes(focused)) return 'wrap';
        return focused.tabIndex >= 0 || focused.matches('a[href],button,input,select,textarea,summary,[contenteditable]')
          ? 'outside' : 'other';
      }, account);
      if (destination === 'internal') internal++;
      else if (destination === 'outside') outsideControl++;
      else if (destination === 'other') other++;
    }
  }
  return { passed: internal > 0 && outsideControl === 0 && other === 0, internal, outsideControl, other, keypresses: 24 };
}

async function media(cdp, name, value) {
  await cdp.call('Emulation.setEmulatedMedia', { media: 'screen', features: name ? [{ name, value }] : [] });
}

async function viewport(cdp, width, height, deviceScaleFactor) {
  await cdp.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
  await until(() => pageFunction(cdp, (width, dpr) => innerWidth === width && devicePixelRatio === dpr,
    width, deviceScaleFactor), 'viewport_metrics_not_applied');
}

async function setBrowserZoom(cdp, browserProduct) {
  const scheme = browserProduct.startsWith('Edg/') ? 'edge' : 'chrome';
  const target = `${scheme}://settings/appearance`;
  const response = await cdp.call('Page.navigate', { url: target });
  ensure(!response.errorText, 'browser_settings_navigation_failed');
  await until(() => pageFunction(cdp, url => location.href === url && document.readyState === 'complete'
    && typeof globalThis.chrome?.settingsPrivate?.setDefaultZoom === 'function', target), 'browser_zoom_settings_unavailable');
  await cdp.evaluate('chrome.settingsPrivate.setDefaultZoom(2)');
  await until(() => cdp.evaluate('new Promise(resolve => chrome.settingsPrivate.getDefaultZoom(value => resolve(value === 2)))'),
    'browser_zoom_not_applied');
}

function spinnerStyle() {
  const probe = document.createElement('span');
  probe.className = 'spinner';
  document.body.append(probe);
  const style = getComputedStyle(probe);
  const result = {
    matched: matchMedia('(prefers-reduced-motion: reduce)').matches,
    animationDurationSeconds: Number.parseFloat(style.animationDuration),
    iterationCount: style.animationIterationCount,
  };
  probe.remove();
  return result;
}

function measureOverflow() {
  const root = document.documentElement;
  const clientWidth = root.clientWidth;
  const layoutWidth = root.getBoundingClientRect().width;
  const rootWidth = root.scrollWidth;
  const bodyWidth = document.body.scrollWidth;
  // At browser zoom the viewport can end on a fractional CSS pixel. The body's
  // rounded scrollWidth and the root's integer clientWidth can then differ by one.
  const horizontalOverflow = Math.max(0, rootWidth - clientWidth, bodyWidth - Math.round(layoutWidth));
  return { width: innerWidth, clientWidth, layoutWidth, rootWidth, bodyWidth, dpr: devicePixelRatio,
    viewportScale: visualViewport?.scale, horizontalOverflow };
}

function mobileNav(expected) {
  const controls = [...document.querySelectorAll('nav[aria-label="移动导航"] button')];
  const usable = controls.filter(button => {
    const box = button.getBoundingClientRect();
    return getComputedStyle(button).visibility === 'visible' && !button.disabled && button.tabIndex >= 0
      && box.width > 0 && box.height > 0 && box.left >= 0 && box.right <= innerWidth + 1
      && box.top >= 0 && box.bottom <= innerHeight + 1
      && button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  });
  return {
    passed: usable.length === expected.length && controls.length === expected.length
      && usable.every((button, index) => button.textContent.trim() === expected[index]),
    controlCount: controls.length, usableCount: usable.length,
  };
}

async function activateByKeyboard(cdp) {
  const key = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 };
  await cdp.call('Input.dispatchKeyEvent', { type: 'keyDown', text: '\r', ...key });
  await cdp.call('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
}

function activeControl(selector) {
  const node = document.activeElement;
  const rect = node.getBoundingClientRect();
  const points = [.2, .5, .8].map(fraction =>
    document.elementFromPoint(rect.x + rect.width * fraction, rect.y + rect.height / 2));
  return { matches: node.matches(selector), focusVisible: node.matches(':focus-visible'),
    visiblePoints: points.filter(point => node.contains(point)).length, y: Math.round(rect.y) };
}

function visibleFocus(value) {
  return value.matches && value.focusVisible && value.visiblePoints === 3;
}

async function loginErrorFocus(cdp) {
  for (const [selector, text] of [['input[autocomplete="username"]', 'qa-missing-user'],
    ['input[type="password"]', 'fixture-invalid-password']]) {
    ensure(await pageFunction(cdp, selector => {
      const input = document.querySelector(selector);
      if (!input) return false;
      input.focus();
      return true;
    }, `${account} ${selector}`), 'account_field_missing');
    await cdp.call('Input.insertText', { text });
  }
  await key(cdp, 'Tab', 9);
  const submit = `${account} button[type="submit"]`;
  ensure(visibleFocus(await pageFunction(cdp, activeControl, submit)), 'account_submit_focus_missing');
  await activateByKeyboard(cdp);
  await until(() => pageFunction(cdp, checkVisible, `${account} [role="alert"]`), 'login_error_missing');
  const alert = (await cdp.call('Accessibility.getFullAXTree')).nodes.some(node => !node.ignored
    && node.role?.value === 'alert' && node.properties?.some(prop => prop.name === 'live' && prop.value?.value === 'assertive'));
  await delay(250);
  const returned = await pageFunction(cdp, activeControl, submit);
  await key(cdp, 'Tab', 9, 8);
  const previous = await pageFunction(cdp, activeControl, `${account} input[type="password"]`);
  return { passed: alert && visibleFocus(returned) && visibleFocus(previous), alert, returned, previous };
}

async function vehicleEvidenceFocus(cdp, origin) {
  await go(cdp, origin, 'vehicles');
  ensure(await pageFunction(cdp, openControl, '.vehicle-query-panel button', '在线核验配置'), 'su7_query_unavailable');
  await until(() => pageFunction(cdp, checkVisible, '.vehicle-fitment-panel .axle-pair'), 'su7_fitments_missing', 28000);
  const filters = '.vehicle-fitment-panel .vehicle-filters label';
  for (const [selector, pattern] of [[`${filters}:first-child select`, 'Max'], [`${filters}:nth-child(2) select`, '20.*运动.*选配']]) {
    ensure(await pageFunction(cdp, (selector, pattern) => {
      const select = document.querySelector(selector);
      const option = select && [...select.options].find(value => new RegExp(pattern).test(value.textContent));
      if (!option) return false;
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(select, option.value);
      select.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }, selector, pattern), 'su7_expected_fitment_missing');
  }
  const sizes = await pageFunction(cdp, () => [...document.querySelectorAll('.axle-card .axle-size')].map(node => node.textContent.trim()));
  const opener = '.fitment-evidence-actions .evidence-link';
  ensure(await pageFunction(cdp, selector => {
    const trigger = document.querySelector(selector);
    if (!trigger) return false;
    trigger.focus();
    return true;
  }, opener), 'su7_evidence_trigger_missing');
  await activateByKeyboard(cdp);
  const close = '.evidence-detail button';
  await until(() => pageFunction(cdp, checkVisible, close, '关闭车型原件'), 'su7_evidence_close_missing');
  const opened = await pageFunction(cdp, activeControl, close);
  ensure(visibleFocus(opened), 'su7_evidence_focus_missing');
  await activateByKeyboard(cdp);
  await until(() => cdp.evaluate(`!document.querySelector(${JSON.stringify(close)})`), 'su7_evidence_did_not_close');
  const returned = [];
  for (const ms of [0, 150, 350]) {
    await delay(ms);
    returned.push(await pageFunction(cdp, activeControl, opener));
  }
  return { passed: sizes.join(',') === '245/40R20,265/40R20' && returned.every(visibleFocus), sizes, opened, returned };
}

async function main() {
  const { values } = parseArgs({ options: {
    chrome: { type: 'string' }, output: { type: 'string' },
    origin: { type: 'string', default: 'http://127.0.0.1:3000' }, help: { type: 'boolean' },
    'browser-zoom': { type: 'boolean' }, 'su7-fixture': { type: 'boolean' },
  } });
  if (values.help) { console.log(usage); return; }
  const originUrl = new URL(values.origin);
  ensure(originUrl.protocol === 'http:' && originUrl.hostname === '127.0.0.1' && Number(originUrl.port) >= 1024
    && !originUrl.username && !originUrl.password && originUrl.pathname === '/'
    && !originUrl.search && !originUrl.hash, 'explicit_loopback_web_origin_required');
  ensure(values.chrome && values.output, 'chrome_and_new_output_arguments_required');
  if (values['su7-fixture']) {
    ensure(values['browser-zoom'], 'su7_fixture_requires_browser_zoom');
    const fixture = await fetch(new URL('/api/fixture/state', originUrl), { signal: AbortSignal.timeout(2500) });
    ensure(fixture.ok && (await fixture.json()).fixture === 'v1-su7-candidate', 'su7_fixture_required');
  }
  const chrome = resolve(values.chrome);
  const output = resolve(values.output);
  ensure(dirname(output) === artifacts && /^[a-z0-9][a-z0-9-]{0,47}$/i.test(output.slice(artifacts.length + 1)),
    'output_must_be_new_direct_artifacts_child');
  const artifactStat = await lstat(artifacts);
  ensure(artifactStat.isDirectory() && !artifactStat.isSymbolicLink(), 'plain_artifacts_directory_required');
  ensure((await lstat(chrome)).isFile(), 'chromium_executable_required');
  const manifest = require('axe-core/package.json');
  ensure(manifest.version === axeVersion, 'axe_package_version_mismatch');
  const axeSource = await readFile(join(dirname(require.resolve('axe-core')), 'axe.min.js'), 'utf8');
  await mkdir(output);

  const receipt = {
    schema: 'wcag-core-flows-web-qa@1',
    startedAt: new Date().toISOString(), target: 'production-web-loopback',
    axe: { version: axeVersion, sha256: createHash('sha256').update(axeSource).digest('hex'), tags: axeTags },
    coverage: { automatedOnly: true, actualBrowserZoom: false, screenReader: false },
    checks: [],
  };
  let chromeProcess;
  let cdp;
  let phase = 'browser_start';
  const check = async (id, run) => {
    try { receipt.checks.push({ id, ...await run() }); }
    catch (error) {
      receipt.checks.push({ id, passed: false, error: error instanceof AuditError ? error.message : error.name });
    }
  };
  const states = ['query', 'account', 'registration', 'vehicles', 'garage', 'offline_library'];
  const examine = async (state, operation) => {
    try {
      await openState(cdp, originUrl.origin, state);
      return await operation();
    } finally { await dismissDialog(cdp); }
  };
  try {
    chromeProcess = await startChromium(chrome, output);
    cdp = await connect(await chromeProcess.endpoint());
    const browser = await cdp.call('Browser.getVersion');
    ensure(/^(Chrome|Chromium|HeadlessChrome|Edg)\/[\d.]+$/.test(browser.product), 'unexpected_chromium_product');
    receipt.browser = { product: browser.product };
    await cdp.call('Page.enable');
    await cdp.call('Page.bringToFront');
    phase = 'desktop_viewport';
    await viewport(cdp, 1440, 900, 1);
    for (const state of states) {
      await check(`axe_desktop_${state}`, () => examine(state, () => scan(cdp, axeSource)));
    }
    await check('keyboard_desktop_reachability', () => examine('query', () => keyboardReach(cdp)));
    await check('keyboard_account_modal_focus', () => examine('account', () => modalFocus(cdp)));
    await check('keyboard_account_escape', () => examine('account', async () => {
      await key(cdp, 'Escape', 27);
      await until(() => cdp.evaluate('!document.querySelector("dialog.account-dialog[open]")'),
        'escape_did_not_close_account_dialog');
      return { passed: true };
    }));

    phase = 'media_preferences';
    await check('reduced_motion_spinner', async () => {
      await go(cdp, originUrl.origin, 'query');
      const before = await pageFunction(cdp, spinnerStyle);
      await media(cdp, 'prefers-reduced-motion', 'reduce');
      try {
        const reduced = await pageFunction(cdp, spinnerStyle);
        return { passed: !before.matched && before.animationDurationSeconds > 0.01
          && reduced.matched && reduced.animationDurationSeconds <= 0.01 && reduced.iterationCount === '1', before, reduced };
      } finally { await media(cdp); }
    });
    await media(cdp, 'forced-colors', 'active');
    await check('forced_colors_palette', async () => {
      await go(cdp, originUrl.origin, 'query');
      const value = await pageFunction(cdp, () => ({
        matched: matchMedia('(forced-colors: active)').matches,
        ink: getComputedStyle(document.documentElement).getPropertyValue('--ink').trim(),
      }));
      return { passed: value.matched && value.ink.toLowerCase() === 'canvastext', ...value };
    });
    for (const state of states) {
      await check(`axe_forced_colors_${state}`, () => examine(state, () => scan(cdp, axeSource)));
    }
    await media(cdp);

    phase = 'reflow_320';
    const reflow = async (id, state, width, dpr, settingsZoom = false) => check(id, () => examine(state, async () => {
      const result = await pageFunction(cdp, measureOverflow);
      return { passed: result.width === width && result.dpr === dpr && result.horizontalOverflow === 0
        && (!settingsZoom || result.viewportScale === 1), ...result };
    }));
    const nav = async id => check(id, () => examine('query', () => pageFunction(cdp, mobileNav, navLabels)));
    await viewport(cdp, 320, 800, 1);
    for (const state of ['query', 'vehicles', 'garage', 'account']) {
      await reflow(`reflow_320_${state}`, state, 320, 1);
    }
    await nav('reflow_320_mobile_navigation');

    const settingsZoom = values['browser-zoom'];
    phase = settingsZoom ? 'browser_zoom_200' : 'zoom_equivalent_200';
    if (settingsZoom) {
      await viewport(cdp, 1440, 900, 1);
      await setBrowserZoom(cdp, browser.product);
      receipt.coverage.actualBrowserZoom = true;
    } else {
      await viewport(cdp, 720, 800, 2);
    }
    for (const state of ['query', 'garage']) {
      await reflow(`${phase}_${state}`, state, 720, 2, settingsZoom);
      await check(`axe_${phase}_${state}`, () => examine(state, () => scan(cdp, axeSource)));
    }
    await nav(`${phase}_mobile_navigation`);
    if (values['su7-fixture']) {
      await check('zoom_fixture_login_error_focus', () => examine('account', () => loginErrorFocus(cdp)));
      await check('zoom_fixture_vehicle_evidence_focus', () => vehicleEvidenceFocus(cdp, originUrl.origin));
    }
  } catch (error) {
    receipt.error = { phase, code: error instanceof AuditError ? error.message : error.name };
  } finally {
    if (cdp) {
      try { await cdp.call('Browser.close'); }
      catch (error) {
        if (error.message !== 'cdp_socket_closed') receipt.closeError = 'browser_close_command_failed';
      }
      cdp.close();
    }
    receipt.browserClosed = chromeProcess ? await chromeProcess.close() : false;
    receipt.completedAt = new Date().toISOString();
    receipt.passedCount = receipt.checks.filter(item => item.passed).length;
    receipt.failedCount = receipt.checks.length - receipt.passedCount;
    receipt.passed = !receipt.error && !receipt.closeError && receipt.browserClosed && receipt.failedCount === 0;
    await writeFile(join(output, 'result.json'), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
  }
  console.log(JSON.stringify({ passed: receipt.passed, passedCount: receipt.passedCount, failedCount: receipt.failedCount }));
  if (!receipt.passed) process.exitCode = 1;
}

await main().catch(error => {
  console.error(error instanceof AuditError ? error.message : 'wcag_qa_setup_failed');
  process.exitCode = 1;
});
