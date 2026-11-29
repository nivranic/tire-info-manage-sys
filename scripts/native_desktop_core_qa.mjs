// Drive dedicated local QA instances of a real Tauri/WebView2 host and Next.js.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { lstat, realpath, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const usage = 'node scripts/native_desktop_core_qa.mjs --native-cdp-port PORT --native-url URL '
  + '--web-cdp-port PORT --web-url ORIGIN --fixture-url ORIGIN --output PATH';
const account = 'dialog[open].account-dialog';
const library = 'dialog[open][aria-labelledby="offline-library-title"]';
const plan = 'dialog[open][aria-labelledby="offline-plan-title"]';
const preview = plan + ' [aria-label="设备离线内容预览"]';
const garageEditor = 'dialog[open]:has(.garage-form-grid)';

function parsePort(raw) {
  const value = Number(raw);
  assert(/^\d+$/.test(raw) && Number.isInteger(value) && value >= 1024 && value <= 65535,
    'Use an explicit unprivileged local port.');
  return value;
}

function loopbackOrigin(raw) {
  const url = new URL(raw);
  assert(url.protocol === 'http:' && url.hostname === '127.0.0.1' && url.port &&
    !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash,
    'Use an explicit HTTP origin on 127.0.0.1.');
  parsePort(url.port);
  return url.origin;
}

async function configFromArgs() {
  const names = ['native-cdp-port', 'native-url', 'web-cdp-port', 'web-url', 'fixture-url', 'output'];
  const options = Object.fromEntries(names.map(name => [name, { type: 'string' }]));
  const { values } = parseArgs({ options: { ...options, help: { type: 'boolean' } } });
  if (values.help) return null;
  assert(names.every(name => values[name]), usage);
  const native = new URL(values['native-url']).href;
  const packaged = ['http://tauri.localhost/', 'http://tauri.localhost/index.html',
    'tauri://localhost/', 'tauri://localhost/index.html'].includes(native);
  assert(packaged || ['http://127.0.0.1:1420/', 'http://127.0.0.1:1420/index.html'].includes(native),
    'Use the configured native entry.');
  const web = loopbackOrigin(values['web-url']);
  const fixture = loopbackOrigin(values['fixture-url']);
  const nativeCdp = parsePort(values['native-cdp-port']);
  const webCdp = parsePort(values['web-cdp-port']);
  const localPorts = [nativeCdp, webCdp, Number(new URL(web).port), Number(new URL(fixture).port)];
  if (!packaged) localPorts.push(1420);
  assert(new Set(localPorts).size === localPorts.length && new URL(fixture).port !== '8000',
    'Use distinct endpoints and a private fixture port.');

  const project = await realpath(fileURLToPath(new URL('../', import.meta.url)));
  const artifactRoot = join(project, '.artifacts');
  assert.equal(await realpath(artifactRoot), artifactRoot, 'Use the actual project artifacts directory.');
  const requested = resolve(values.output);
  const parent = await realpath(dirname(requested));
  const child = relative(artifactRoot, parent);
  assert(child && !isAbsolute(child) && !child.split(/[\\/]/).includes('..'),
    'Put the receipt in an existing child of the project artifacts directory.');
  assert(basename(requested).endsWith('.json'), 'Use a new JSON receipt name.');
  const output = join(parent, basename(requested));
  const present = await lstat(output).then(() => true, error => {
    if (error.code === 'ENOENT') return false;
    throw error;
  });
  assert(!present, 'The receipt already exists.');
  return { native, nativeMode: packaged ? 'packaged' : 'debug', nativeCdp, web, webCdp, fixture, output };
}

async function json(url) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) });
  assert(response.ok, 'A required QA endpoint did not return success.');
  return response.json();
}

async function fixtureState(origin, prefix = '') {
  const result = await json(origin + prefix + '/fixture/cross-device');
  assert(result.schema === 'native-cross-device-fixture@1' && result.synthetic === true &&
    typeof result.fixture_id === 'string' && result.fixture_id.length > 0 &&
    Number.isSafeInteger(result.users) && Number.isSafeInteger(result.garage_vehicles),
    'The endpoint did not identify the isolated cross-device fixture.');
  return result;
}

async function attach(port, expectedUrl) {
  const pages = await json('http://127.0.0.1:' + port + '/json/list');
  const matches = pages.filter(page => page.type === 'page' && page.url === expectedUrl);
  assert(matches.length === 1, 'CDP must expose exactly one matching page.');
  const url = new URL(matches[0].webSocketDebuggerUrl);
  assert(url.protocol === 'ws:' && ['127.0.0.1', 'localhost'].includes(url.hostname) &&
    url.port === String(port) && !url.username && !url.password && !url.search && !url.hash &&
    /^\/devtools\/page\/[a-zA-Z0-9_-]+$/.test(url.pathname), 'Expected a local CDP WebSocket.');
  const socket = new WebSocket('ws://127.0.0.1:' + port + url.pathname);
  const pending = new Map();
  let sequence = 0;
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timer);
    if (message.error) request.reject(new Error('QA CDP command failed.'));
    else request.accept(message.result);
  });
  socket.addEventListener('close', () => {
    for (const { timer, reject } of pending.values()) {
      clearTimeout(timer);
      reject(new Error('QA CDP connection closed.'));
    }
    pending.clear();
  });
  try {
    await new Promise((accept, reject) => {
      const timer = setTimeout(() => reject(new Error('QA CDP connection timed out.')), 5000);
      socket.addEventListener('open', () => { clearTimeout(timer); accept(); }, { once: true });
      socket.addEventListener('error', () => {
        clearTimeout(timer);
        reject(new Error('QA CDP connection failed.'));
      }, { once: true });
    });
  } catch (error) { socket.close(); throw error; }

  return {
    close: () => socket.close(),
    async evaluate(fn, ...args) {
      const expression = '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
      const result = await new Promise((accept, reject) => {
        assert.equal(socket.readyState, WebSocket.OPEN, 'The QA CDP connection is closed.');
        const id = ++sequence;
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error('A browser operation timed out.'));
        }, 35000);
        pending.set(id, { timer, accept, reject });
        socket.send(JSON.stringify({ id, method: 'Runtime.evaluate',
          params: { expression, awaitPromise: true, returnByValue: true } }));
      });
      // CDP exception details may contain values typed into forms.
      assert(!result.exceptionDetails, 'A browser-side QA operation failed.');
      return result.result.value;
    },
  };
}

function probeUi({ action, scope, selector, text, value }) {
  const root = scope ? document.querySelector(scope) : document;
  if (!root) return false;
  const target = [...root.querySelectorAll(selector)].find(element => {
    if (!element.getClientRects().length) return false;
    if (!text) return true;
    const label = (element.getAttribute('aria-label') || element.innerText || '').replace(/\s+/g, ' ').trim();
    return text.includes ? label.includes(text.includes) : label === text.exact;
  });
  if (!target) return false;
  if (action === 'see') return true;
  if (action === 'disabled') return target.disabled === true;
  if (target.disabled || target.control?.disabled) return false;
  if (action === 'fill') {
    const input = target.control;
    if (!(input instanceof HTMLInputElement)) return false;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  } else target.click();
  return true;
}

async function ui(client, action, selector, label, scope, value) {
  const text = typeof label === 'string' ? { exact: label } : label;
  const deadline = Date.now() + 20000;
  do {
    if (await client.evaluate(probeUi, { action, scope, selector, text, value })) return;
    await delay(100);
  } while (Date.now() < deadline);
  throw new Error('A required QA control or visible state was unavailable.');
}

const click = (client, label, scope, selector = 'button') => ui(client, 'click', selector, label, scope);
const see = (client, selector, label, scope) => ui(client, 'see', selector, label, scope);
const fill = (client, scope, label, value) => ui(client, 'fill', 'label', label, scope, value);
const invoke = (client, command) => client.evaluate(name => window.__TAURI_INTERNALS__.invoke(name), command);

async function openAccount(client) {
  await click(client, undefined, '.topbar', 'button[aria-label^="打开本机账户"], button[aria-label^="账户 ·"]');
  await see(client, 'h2', '本机账户', account);
}

async function signIn(client, user, role, register = false) {
  await openAccount(client);
  if (register) await click(client, '注册新账户', account);
  await fill(client, account, '用户名', user.name);
  await fill(client, account, '密码', user.password);
  await click(client, register ? '注册并登录' : '登录', account, 'button[type="submit"]');
  await see(client, 'small', '@' + user.name, account + ' .account-summary');
  await see(client, '.tag', role, account + ' .account-summary');
  await click(client, '关闭账户窗口', account);
}

async function openGarage(client) {
  await click(client, { includes: '我的车库' }, 'nav[aria-label="主导航"]');
  await see(client, 'h2', '我的车辆', '.garage-workspace');
}

async function openLibrary(client) {
  await click(client, '设备离线资料库', '.desktop-bar');
  await see(client, 'h2', '设备离线资料库', library);
}

async function run(config) {
  const receipt = { schema: 'native-desktop-core-qa@1', native_mode: config.nativeMode, checks: [], status: 'failed' };
  const { checks } = receipt;
  const clients = [];
  let step = 'prove shared isolated fixture';
  try {
    const direct = await fixtureState(config.fixture);
    const proxied = await fixtureState(config.web, '/api');
    assert(direct.fixture_id === proxied.fixture_id && direct.users === 0 && direct.garage_vehicles === 0 &&
      proxied.users === 0 && proxied.garage_vehicles === 0, 'Both surfaces must use the same fresh QA fixture.');

    step = 'verify the fixture allows the Web origin';
    const preflight = await fetch(config.fixture + '/v1/auth/login', {
      method: 'OPTIONS', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { Origin: config.web, 'Access-Control-Request-Method': 'POST' },
    });
    assert(preflight.ok && preflight.headers.get('access-control-allow-origin') === config.web,
      'Configure this fixture to allow the explicit Web origin before starting account checks.');

    step = 'connect native shell and web browser';
    const desktop = await attach(config.nativeCdp, config.native);
    clients.push(desktop);
    const web = await attach(config.webCdp, config.web + '/');
    clients.push(web);
    const isNative = () => typeof window.__TAURI_INTERNALS__?.invoke === 'function';
    const deadline = Date.now() + 20000;
    let desktopReady = false;
    do {
      desktopReady = await desktop.evaluate(isNative).catch(error => {
        if (error.message === 'QA CDP command failed.') return false;
        throw error;
      });
      if (!desktopReady) await delay(200);
    } while (!desktopReady && Date.now() < deadline);
    assert(desktopReady && !await web.evaluate(isNative), 'Expected separate native and Web surfaces.');
    const host = await invoke(desktop, 'desktop_status');
    assert(host.api_base_url === config.fixture && host.session_store === 'os_secure_store' &&
      host.session_persistent === true && !host.error, 'The native host has no secure session for this fixture.');
    const storage = await invoke(desktop, 'offline_status');
    const empty = await invoke(desktop, 'offline_list');
    assert(storage.available && storage.storage === 'native_encrypted_files' && storage.encryption === 'os_secure_store' &&
      storage.persistence === 'app_private' && storage.total_bytes === 0 && storage.profile_id && storage.owner_epoch === 1 &&
      empty.profile_id === storage.profile_id && empty.owner_epoch === storage.owner_epoch && empty.items.length === 0,
      'Start the native host in a fresh, empty QA profile.');
    await see(desktop, '.desktop-connection.ready', '本机 API 已连接 · 系统安全会话');
    await see(web, '.connection.connected', 'API 已连接');
    receipt.native_version = host.version;
    checks.push('desktop_host_ready_with_secure_session');

    const nonce = randomBytes(8).toString('hex');
    const owner = { name: 'qa_desk_a_' + nonce, password: randomBytes(24).toString('base64url') };
    const other = { name: 'qa_desk_b_' + nonce, password: randomBytes(24).toString('base64url') };
    const car = { nickname: 'QA Native ' + nonce, maker: 'QA Motors', model: 'QA Cross' };

    step = 'register first account in native UI';
    await signIn(desktop, owner, '管理员', true);
    checks.push('first_native_account_is_admin');

    step = 'create garage record in native UI';
    await openGarage(desktop);
    await click(desktop, '添加车辆', '.garage-workspace');
    await fill(desktop, garageEditor, '车辆昵称', car.nickname);
    await fill(desktop, garageEditor, '车辆品牌', car.maker);
    await fill(desktop, garageEditor, '车型', car.model);
    await click(desktop, '保存车辆记录', garageEditor);
    await see(desktop, '.garage-card h3', car.nickname);
    checks.push('garage_vehicle_created_via_native_ui');

    step = 'preview garage context and require consent';
    await openLibrary(desktop);
    await click(desktop, '选择范围并保存到设备', library);
    await click(desktop, '生成本次内容预览', plan);
    await see(desktop, 'p', { includes: '车库档案 1 /' }, preview);
    await click(desktop, '核对将保存的个人档案与关注（1 条）', preview, 'summary');
    await see(desktop, 'article > strong', '车库档案 · 本地工作区', preview);
    await ui(desktop, 'disabled', 'button', '确认保存到此设备', plan);
    checks.push('offline_plan_includes_one_garage_context');

    step = 'save consented offline pack in native UI';
    await click(desktop, undefined, plan, '.review-checkbox input[type="checkbox"]');
    await click(desktop, '确认保存到此设备', plan);
    await see(desktop, '.offline-pack-list h3', '本机已保存 1 份', library);
    const saved = await invoke(desktop, 'offline_list');
    assert(saved.profile_id === storage.profile_id && saved.owner_epoch === storage.owner_epoch && saved.items.length === 1,
      'The native pack was not saved under the original QA owner.');
    const [slot] = saved.items;
    assert(slot.generation === 1 && slot.byte_count > 0 && /^[0-9a-f]{64}$/.test(slot.sha256) &&
      slot.locked === false && slot.previous_owner === false, 'Expected a new current-owner pack.');
    receipt.offline_pack_bytes = slot.byte_count;
    checks.push('offline_pack_saved_to_device');
    await click(desktop, '关闭', library);

    step = 'reset secure session to anonymous';
    await click(desktop, '连接与会话', '.desktop-bar', 'summary');
    await click(desktop, '重置本机安全会话', '.desktop-bar');
    await click(desktop, '确认重置', '.desktop-bar');
    await see(desktop, '.desktop-connection.ready', '本机 API 已连接 · 系统安全会话');
    await openAccount(desktop);
    await see(desktop, 'button', '注册新账户', account);
    await click(desktop, '关闭账户窗口', account);
    checks.push('secure_session_reset_returns_to_anonymous');

    step = 'register second account in native UI';
    await signIn(desktop, other, '研究员', true);
    checks.push('second_native_account_is_researcher');

    step = 'verify old owner slot remains locked';
    await openLibrary(desktop);
    await see(desktop, '.offline-pack-item .tag', '旧归属 · 已锁定', library);
    const changed = await invoke(desktop, 'offline_list');
    assert(changed.profile_id === saved.profile_id && changed.owner_epoch === saved.owner_epoch + 1 &&
      changed.items.length === 1 && changed.items[0].slot_id === slot.slot_id &&
      changed.items[0].generation === slot.generation && changed.items[0].sha256 === slot.sha256 &&
      changed.items[0].locked && changed.items[0].previous_owner, 'Expected the original pack to remain locked as old owner data.');
    await click(desktop, { includes: '旧归属 · 已锁定' }, library, '.offline-pack-item');
    await see(desktop, 'p', '未确认前不读取此包的证据与个人内容。', library);
    checks.push('previous_owner_slot_locked_and_marked');

    step = 'separately confirm old owner access and read native history';
    await click(desktop, '单独确认查看旧设备历史', library);
    await see(desktop, 'h3', '确认查看旧归属的设备历史？', library);
    await click(desktop, '确认查看旧历史', library);
    await see(desktop, '.offline-pack-item .tag', '旧归属 · 仅历史查看', library);
    await click(desktop, { includes: '旧归属 · 仅历史查看' }, library, '.offline-pack-item');
    await click(desktop, { includes: car.nickname }, library, '.offline-search-item');
    await see(desktop, '.offline-detail .review-warning', '这是已单独确认查看的旧归属设备副本，不属于当前在线会话。', library);
    const unlocked = await invoke(desktop, 'offline_list');
    assert(unlocked.owner_epoch === changed.owner_epoch && unlocked.items.length === 1 &&
      unlocked.items[0].slot_id === slot.slot_id && unlocked.items[0].sha256 === slot.sha256 &&
      unlocked.items[0].previous_owner && !unlocked.items[0].locked, 'Unlock did not preserve old ownership.');
    checks.push('previous_owner_unlock_keeps_old_owner_marker');

    step = 'sign into Web as the native vehicle owner';
    await signIn(web, owner, '管理员');
    checks.push('web_login_same_native_account');

    step = 'read native vehicle in Web garage';
    await openGarage(web);
    await see(web, '.garage-card h3', car.nickname);
    checks.push('web_garage_shows_native_created_vehicle');
    await see(web, '.garage-card p', { includes: car.maker + ' ' + car.model }, '.garage-workspace');
    const final = await fixtureState(config.fixture);
    assert(final.fixture_id === direct.fixture_id && final.users === 2 && final.garage_vehicles === 1,
      'Unexpected user or garage totals in the shared fixture.');
    checks.push('web_garage_preserves_native_vehicle_fields');
    receipt.status = 'passed';
  } catch (error) {
    receipt.failed_step = step;
    receipt.failure = error.code === 'ERR_ASSERTION' ? 'assertion_failed' : 'qa_operation_failed';
  } finally {
    for (const client of clients) client.close();
    receipt.completed_at = new Date().toISOString();
    await writeFile(config.output, JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
  }
  console.log(JSON.stringify(receipt));
  return receipt.status === 'passed' ? 0 : 1;
}

try {
  const config = await configFromArgs();
  if (config) process.exitCode = await run(config);
  else console.log(usage);
} catch {
  console.error('Native desktop QA configuration or receipt write failed.');
  console.error(usage);
  process.exitCode = 1;
}
