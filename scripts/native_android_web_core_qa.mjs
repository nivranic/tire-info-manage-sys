import { execFile, spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs, promisify } from 'node:util';

const exec = promisify(execFile);
const root = resolve(import.meta.dirname, '..');
const packageName = 'org.taiji.tireintelligence.mobile.offlineqa';
const activity = `${packageName}/org.taiji.tireintelligence.mobile.MainActivity`;
const accountDialog = 'dialog.account-dialog:modal';
const garageDialog = 'dialog[aria-label="添加车库车辆"]:modal';
const timeout = 15000;
const usage = `Usage: node scripts/native_android_web_core_qa.mjs --adb <adb> --aapt <aapt> --apk <offlineQa APK> --chrome <chromium> --emulator-lease .artifacts/<owner-slot>/<lease.json> --api-origin http://127.0.0.1:<port> --web-origin http://127.0.0.1:<port> --device-api-port <APK port> --output .artifacts/<new-slot> [--adb-server-port 5037]
Requires Node 22.12+, a fresh production Web build pointing at the private fixture API, and a booted, disposable, exclusively QA-owned Android emulator. The caller owns the emulator and its loopback ADB server.
Lease JSON uses schema android-web-qa-emulator@1 and fields serial, avd_name, launcher_pid, and exclusive_run_owned: true. The script verifies the live emulator and exact APK before installing, and removes only the package and maps it creates.
Writes result.json with nine same-account Garage checks. It never enumerates devices or exports screen, account, or session data.`;

class QaError extends Error {}
function ensure(value, code) {
  if (!value) throw new QaError(code);
}

async function until(read, code, budget = timeout) {
  const deadline = Date.now() + budget;
  do {
    const result = await read();
    if (result) return result;
    await delay(100);
  } while (Date.now() < deadline);
  throw new QaError(code);
}

function port(value) {
  const number = Number(value);
  ensure(/^\d{1,5}$/.test(String(value)) && number >= 1024 && number <= 65535, 'invalid_port');
  return number;
}

function loopback(input) {
  const url = new URL(input);
  ensure(url.protocol === 'http:' && url.hostname === '127.0.0.1' && !url.username && !url.password
    && url.pathname === '/' && !url.search && !url.hash, 'invalid_loopback_origin');
  port(url.port);
  return url.origin;
}

async function ensureAdbServer(serverPort) {
  const socket = createConnection(serverPort, '127.0.0.1');
  try {
    const connected = await new Promise(done => {
      socket.setTimeout(2000);
      socket.once('connect', () => done(true));
      socket.once('error', () => done(false));
      socket.once('timeout', () => done(false));
    });
    ensure(connected, 'explicit_loopback_adb_server_unavailable');
  } finally {
    socket.destroy();
  }
}

async function checksum(file) {
  const hash = createHash('sha256');
  for await (const part of createReadStream(file)) hash.update(part);
  return hash.digest('hex');
}

async function readLease(file, artifacts) {
  const path = resolve(file);
  ensure(path.startsWith(artifacts + (process.platform === 'win32' ? '\\' : '/'))
    && await realpath(path) === path && (await lstat(path)).isFile(), 'invalid_emulator_lease_path');
  const lease = JSON.parse(await readFile(path, 'utf8'));
  const match = /^emulator-(\d{4})$/.exec(lease.serial);
  const consolePort = match ? Number(match[1]) : 0;
  ensure(lease.schema === 'android-web-qa-emulator@1' && lease.exclusive_run_owned === true
    && consolePort >= 5554 && consolePort <= 5682 && consolePort % 2 === 0
    && /^[A-Za-z0-9_.-]{1,80}$/.test(lease.avd_name)
    && Number.isInteger(lease.launcher_pid) && lease.launcher_pid > 0, 'dedicated_emulator_lease_required');
  ensureLauncher(lease);
  return lease;
}

function ensureLauncher(lease) {
  try { process.kill(lease.launcher_pid, 0); }
  catch { throw new QaError('owned_emulator_launcher_unavailable'); }
}

function adbFor(executable, serverPort, lease) {
  const inheritedAdbSettings = ['ADB_SERVER_SOCKET', 'ANDROID_ADB_SERVER_ADDRESS', 'ANDROID_ADB_SERVER_PORT', 'ANDROID_SERIAL'];
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !inheritedAdbSettings.includes(key.toUpperCase())));
  return async (args, code, absent = false) => {
    ensureLauncher(lease);
    await ensureAdbServer(serverPort);
    try {
      const result = await exec(executable, ['-H', '127.0.0.1', '-P', String(serverPort), '-s', lease.serial, ...args], {
        timeout: 120000, maxBuffer: 1024 * 1024, windowsHide: true, env,
      });
      return result.stdout.trim();
    } catch (error) {
      if (absent && error.code === 1 && !error.stdout?.trim() && !error.stderr?.trim()) return '';
      throw new QaError(code);
    }
  };
}

async function fixtureState(api, web, users, garageVehicles) {
  const states = await Promise.all([`${api}/fixture/cross-device`, `${web}/api/fixture/cross-device`].map(async url => {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) });
    ensure(response.ok, 'isolated_fixture_unavailable');
    const state = await response.json();
    ensure(state.schema === 'native-cross-device-fixture@1' && state.synthetic === true
      && typeof state.fixture_id === 'string' && state.fixture_id.length > 0
      && state.users === users && state.garage_vehicles === garageVehicles, 'isolated_fixture_count_or_identity_mismatch');
    return state;
  }));
  ensure(states[0].fixture_id === states[1].fixture_id, 'web_rewrite_fixture_mismatch');
  return states[0].fixture_id;
}

async function findPage(debugPort, expectedUrl) {
  const response = await fetch(`http://127.0.0.1:${debugPort}/json/list`, {
    redirect: 'error', signal: AbortSignal.timeout(2000),
  }).catch(() => null);
  if (!response?.ok) return false;
  const pages = (await response.json()).filter(item => item.type === 'page' && expectedUrl(item.url));
  if (!pages.length) return false;
  ensure(pages.length === 1, 'unexpected_cdp_page_count');
  const socket = new URL(pages[0].webSocketDebuggerUrl);
  ensure(socket.protocol === 'ws:' && ['127.0.0.1', 'localhost'].includes(socket.hostname)
    && Number(socket.port) === debugPort && !socket.username && !socket.password
    && /^\/devtools\/page\/[A-Za-z0-9_.-]+$/.test(socket.pathname) && !socket.search && !socket.hash, 'unexpected_cdp_socket');
  socket.hostname = '127.0.0.1';
  return socket;
}

async function connect(endpoint) {
  const socket = new WebSocket(endpoint);
  const pending = new Map();
  let sequence = 0;
  try {
    await until(() => socket.readyState !== WebSocket.CONNECTING, 'cdp_open_timeout');
    ensure(socket.readyState === WebSocket.OPEN, 'cdp_open_failed');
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
    if (message.error) request.reject(new QaError('cdp_command_rejected'));
    else request.resolve(message.result);
  });
  socket.addEventListener('close', () => {
    for (const request of pending.values()) {
      clearTimeout(request.timer);
      request.reject(new QaError('cdp_socket_closed'));
    }
    pending.clear();
  });
  function call(method, params = {}) {
    ensure(socket.readyState === WebSocket.OPEN, 'cdp_socket_unavailable');
    const id = ++sequence;
    return new Promise((resolveCall, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new QaError('cdp_command_timeout'));
      }, timeout);
      pending.set(id, { resolve: resolveCall, reject, timer });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  return { call, close: () => socket.close(), async evaluate(fn, ...args) {
    const expression = `(${fn})(${args.map(value => JSON.stringify(value)).join(',')})`;
    const response = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    ensure(!response.exceptionDetails, 'browser_evaluation_failed');
    return response.result.value;
  } };
}

async function startChromium(executable, output) {
  const profile = join(output, 'profile');
  const browser = spawn(executable, [
    '--headless', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-breakpad', '--disable-crash-reporter', '--user-data-dir=' + profile,
    '--window-size=1280,900',
    '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', 'about:blank',
  ], { cwd: output, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  let ended = false;
  const finished = new Promise(done => {
    const mark = () => { ended = true; done(true); };
    browser.once('exit', mark);
    browser.once('error', mark);
  });
  let debugPortReported;
  let startupTail = '';
  browser.stderr.setEncoding('utf8').on('data', chunk => {
    startupTail = (startupTail + chunk).slice(-4096);
    debugPortReported ??= Number(startupTail.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\/devtools\/browser\//)?.[1]) || undefined;
  });
  const waitForExit = async () => {
    if (await Promise.race([finished, delay(timeout, false)])) return true;
    // Windows can report the process as gone before Node delivers the exit event.
    try { process.kill(browser.pid, 0); return false; }
    catch (error) {
      if (error.code !== 'ESRCH') throw error;
      return true;
    }
  };
  return { async endpoint() {
    const debugPort = await until(async () => {
      ensure(!ended, 'chromium_exited_before_ready');
      if (debugPortReported) return debugPortReported;
      const bytes = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(error => {
        if (error.code === 'ENOENT') return '';
        throw error;
      });
      return Number(bytes.split(/\r?\n/)[0]);
    }, 'chromium_debug_port_unavailable');
    return until(() => findPage(port(debugPort), url => url === 'about:blank'), 'chromium_debug_page_unavailable');
  }, async close() {
    if (await waitForExit()) return true;
    browser.kill();
    return waitForExit();
  } };
}

async function press(page, selector, text, code, prefix = false) {
  await until(() => page.evaluate((selector, text, prefix) => {
    const node = [...document.querySelectorAll(selector)].find(button => {
      const caption = button.textContent.trim();
      return button.getClientRects().length && getComputedStyle(button).visibility === 'visible'
        && !button.disabled && (!text || [text].flat().some(label => prefix ? caption.startsWith(label) : caption === label));
    });
    if (!node) return false;
    node.click();
    return true;
  }, selector, text, prefix), code);
}

async function fill(page, scope, label, value) {
  await until(() => page.evaluate((scope, label, value) => {
    const field = [...document.querySelectorAll(`${scope} label`)].find(node => node.querySelector('span')?.textContent.trim() === label);
    const input = field?.querySelector('input');
    if (!input || input.disabled || !input.getClientRects().length) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }, scope, label, value), 'form_field_unavailable');
}

async function authenticate(page, username, password, register) {
  await press(page, 'button[aria-label="打开本机账户，登录或注册"], button.sidebar-foot', null, 'account_entry_unavailable');
  if (register) await press(page, `${accountDialog} button`, '注册新账户', 'account_registration_unavailable');
  await fill(page, accountDialog, '用户名', username);
  await fill(page, accountDialog, '密码', password);
  await press(page, `${accountDialog} button[type="submit"]`, register ? '注册并登录' : '登录', 'account_submit_unavailable');
  await until(() => page.evaluate(username => {
    const summary = document.querySelector('dialog.account-dialog:modal .account-summary');
    return summary?.querySelector('small')?.textContent.trim() === '@' + username
      && summary.querySelector('.tag')?.textContent.trim() === '管理员';
  }, username), register ? 'mobile_first_admin_unconfirmed' : 'web_same_account_unconfirmed');
  await press(page, `${accountDialog} button[aria-label="关闭账户窗口"]`, null, 'account_close_unavailable');
}

async function openGarage(page) {
  await press(page, '.mobile-nav button, .main-nav button', ['车库', '我的车库'], 'garage_entry_unavailable', true);
  await until(() => page.evaluate(() => document.querySelector('.page-heading h1')?.textContent.trim() === '我的车库'
    && !!document.querySelector('.garage-workspace')), 'garage_ui_unavailable');
}

function displaysCar(page, nickname, fields = null) {
  return page.evaluate((nickname, fields) => [...document.querySelectorAll('.garage-card')].some(card => {
    if (card.querySelector('h3')?.textContent.trim() !== nickname) return false;
    return !fields || card.querySelector(':scope > p')?.textContent.trim().startsWith(`${fields[0]} ${fields[1]} · `);
  }), nickname, fields);
}

async function createVehicle(page, [nickname, brand, model]) {
  await press(page, '.garage-workspace button', '添加车辆', 'add_vehicle_unavailable');
  await fill(page, garageDialog, '车辆昵称', nickname);
  await fill(page, garageDialog, '车辆品牌', brand);
  await fill(page, garageDialog, '车型', model);
  await press(page, `${garageDialog} button[type="submit"]`, '保存车辆记录', 'save_vehicle_unavailable');
  await until(() => displaysCar(page, nickname, [brand, model]), 'created_vehicle_unconfirmed');
}

async function main() {
  const { values } = parseArgs({ options: {
    adb: { type: 'string' }, aapt: { type: 'string' }, apk: { type: 'string' }, chrome: { type: 'string' },
    'emulator-lease': { type: 'string' }, 'api-origin': { type: 'string' }, 'web-origin': { type: 'string' },
    'device-api-port': { type: 'string' }, 'adb-server-port': { type: 'string', default: '5037' },
    output: { type: 'string' }, help: { type: 'boolean', short: 'h' },
  } });
  if (values.help) { console.log(usage); return; }
  ensure(['adb', 'aapt', 'apk', 'chrome', 'emulator-lease', 'api-origin', 'web-origin', 'device-api-port', 'output']
    .every(key => values[key]), 'required_argument_missing');
  const artifacts = await realpath(join(root, '.artifacts'));
  ensure(artifacts === join(root, '.artifacts'), 'artifact_root_redirected');
  const output = resolve(values.output);
  ensure(dirname(output) === artifacts && /^[a-zA-Z0-9][a-zA-Z0-9-]{0,47}$/.test(basename(output)), 'invalid_fresh_output_slot');
  const api = loopback(values['api-origin']);
  const web = loopback(values['web-origin']);
  ensure(api !== web, 'fixture_and_web_origins_must_differ');
  const deviceApiPort = port(values['device-api-port']);
  const serverPort = port(values['adb-server-port']);
  const lease = await readLease(values['emulator-lease'], artifacts);
  const apk = await realpath(resolve(values.apk));
  ensure((await lstat(apk)).isFile() && extname(apk) === '.apk', 'offlineqa_apk_required');
  const executables = await Promise.all([values.adb, values.aapt, values.chrome].map(async value => {
    const file = await realpath(resolve(value));
    ensure((await lstat(file)).isFile(), 'executable_required');
    return file;
  }));
  const [adbPath, aaptPath, chromePath] = executables;
  const adb = adbFor(adbPath, serverPort, lease);
  await mkdir(output);
  const receipt = { schema: 'native-android-web-core-qa@1', passed: false, checks: [], cleanup: {} };
  let android, browser, webPage, forward, reverse = false, installing = false;
  const deviceTcp = `tcp:${deviceApiPort}`;
  const hostTcp = `tcp:${new URL(api).port}`;
  const installedPath = () => adb(['shell', 'pm', 'path', packageName], 'offlineqa_package_lookup_failed', true);
  const verifyInstalled = async () => {
    const match = /^package:(\/data\/app\/[A-Za-z0-9_~./=-]+\/base\.apk)$/.exec(await installedPath());
    ensure(match && !match[1].split('/').includes('..'), 'unexpected_installed_offlineqa_path');
    const checksum = await adb(['shell', 'sha256sum', match[1]], 'installed_apk_hash_unavailable');
    ensure(checksum.split(/\s+/)[0] === receipt.apk_sha256, 'installed_apk_hash_mismatch');
  };
  const checked = name => receipt.checks.push(name);
  async function cleanup(name, work) {
    try { await work(); receipt.cleanup[name] = true; }
    catch { receipt.cleanup[name] = false; }
  }

  try {
    const badging = (await exec(aaptPath, ['dump', 'badging', apk], { timeout, windowsHide: true })).stdout;
    ensure(/^package: name='org\.taiji\.tireintelligence\.mobile\.offlineqa' /m.test(badging)
      && /^application-debuggable\s*$/m.test(badging), 'apk_is_not_debuggable_offlineqa');
    receipt.apk_sha256 = await checksum(apk);
    receipt.script_sha256 = await checksum(import.meta.filename);
    const fixture = await fixtureState(api, web, 0, 0);

    ensure(await adb(['get-state'], 'owned_emulator_offline') === 'device', 'owned_emulator_not_ready');
    const avd = (await adb(['emu', 'avd', 'name'], 'emulator_name_unavailable')).split(/\r?\n/);
    ensure(avd[0]?.trim() === lease.avd_name && avd[1]?.trim() === 'OK', 'emulator_lease_name_mismatch');
    ensure(await adb(['shell', 'getprop', 'sys.boot_completed'], 'emulator_boot_status_unavailable') === '1', 'owned_emulator_not_booted');
    ensure(!await installedPath(), 'existing_offlineqa_package_will_not_be_modified');

    await adb(['reverse', '--no-rebind', deviceTcp, hostTcp], 'android_reverse_mapping_failed');
    reverse = true;
    installing = true;
    const installed = await adb(['install', '--streaming', apk], 'offlineqa_install_failed');
    ensure(/(?:^|\r?\n)Success$/.test(installed), 'offlineqa_install_unconfirmed');
    await verifyInstalled();
    await adb(['shell', 'am', 'start', '-n', activity], 'offlineqa_activity_start_failed');
    const pid = await until(() => adb(['shell', 'pidof', packageName], 'offlineqa_pid_unavailable', true), 'offlineqa_not_running');
    ensure(/^\d+$/.test(pid), 'offlineqa_pid_ambiguous');
    forward = port(await adb(['forward', '--no-rebind', 'tcp:0', `localabstract:webview_devtools_remote_${pid}`], 'android_cdp_forward_failed'));
    const androidEndpoint = await until(() => findPage(forward, url => typeof url === 'string'
      && URL.parse(url)?.origin === 'https://localhost'), 'packaged_android_webview_unavailable');
    android = await connect(androidEndpoint);
    await until(() => android.evaluate(() => window.Capacitor?.getPlatform?.() === 'android'
      && document.querySelector('.mobile-connection.ready')?.textContent.trim() === '本机调试已连接'), 'android_native_transport_unavailable');
    ensure(await android.evaluate(async port => {
      const state = await window.Capacitor.nativePromise('TireNative', 'status', {});
      return state.platform === 'android' && state.mode === 'debug-local' && state.session_persistent
        && state.session_store === 'android_keystore' && state.version.endsWith('-offlineqa')
        && state.api_base_url === `http://127.0.0.1:${port}`;
    }, deviceApiPort), 'android_secure_native_status_mismatch');
    checked('mobile_native_transport_connected_via_adb_reverse');

    const username = `qa_mob_${randomBytes(6).toString('hex')}`;
    const password = randomBytes(24).toString('base64url');
    const mobileCar = ['QA 移动车', 'QA Mobile', 'QA Cross 型'];
    const webCar = ['QA Web 车', 'QA Web Motors', 'QA Web 型'];
    await authenticate(android, username, password, true);
    checked('register_mobile_first_account_as_admin');
    await openGarage(android);
    await createVehicle(android, mobileCar);
    checked('garage_vehicle_created_via_mobile_ui');
    ensure(await fixtureState(api, web, 1, 1) === fixture, 'fixture_identity_changed');

    browser = await startChromium(chromePath, output);
    webPage = await connect(await browser.endpoint());
    const navigation = await webPage.call('Page.navigate', { url: web });
    ensure(!navigation.errorText, 'web_navigation_failed');
    await until(() => webPage.evaluate(origin => location.origin === origin
      && document.querySelector('.connection.connected')?.textContent.trim() === 'API 已连接', web), 'production_web_connection_unavailable');
    await authenticate(webPage, username, password, false);
    checked('web_login_same_mobile_account');
    await openGarage(webPage);
    await until(() => displaysCar(webPage, mobileCar[0]), 'web_mobile_vehicle_missing');
    checked('web_garage_shows_mobile_created_vehicle');
    ensure(await displaysCar(webPage, mobileCar[0], mobileCar.slice(1)), 'web_mobile_vehicle_fields_mismatch');
    checked('web_garage_shows_mobile_vehicle_fields');
    await createVehicle(webPage, webCar);
    checked('garage_vehicle_created_via_web_ui');

    await press(android, '.mobile-nav button', '首页', 'mobile_garage_leave_unavailable');
    await until(() => android.evaluate(() => !document.querySelector('.garage-workspace')), 'mobile_garage_did_not_unmount');
    await openGarage(android);
    await until(() => displaysCar(android, webCar[0], webCar.slice(1)), 'mobile_web_vehicle_missing');
    checked('mobile_garage_shows_web_created_vehicle');
    ensure(await displaysCar(android, mobileCar[0], mobileCar.slice(1)), 'mobile_original_vehicle_missing');
    checked('mobile_garage_keeps_mobile_created_vehicle');
    ensure(await fixtureState(api, web, 1, 2) === fixture, 'fixture_identity_changed');
    ensure(await checksum(import.meta.filename) === receipt.script_sha256, 'qa_script_changed_during_run');
  } catch (error) {
    receipt.failure = error instanceof QaError ? error.message : 'execution_error';
  } finally {
    android?.close();
    if (browser) await cleanup('chromium_closed', async () => {
      await webPage?.call('Browser.close').catch(() => {});
      webPage?.close();
      ensure(await browser.close(), 'chromium_exit_unconfirmed');
    });
    if (forward) await cleanup('adb_forward_removed', () => adb(['forward', '--remove', `tcp:${forward}`], 'forward_cleanup_failed'));
    if (reverse) await cleanup('adb_reverse_removed', () => adb(['reverse', '--remove', deviceTcp], 'reverse_cleanup_failed'));
    if (installing) await cleanup('offlineqa_package_removed', async () => {
      if (await installedPath()) {
        await verifyInstalled();
        ensure(await adb(['uninstall', packageName], 'offlineqa_uninstall_failed') === 'Success', 'offlineqa_uninstall_unconfirmed');
      }
      ensure(!await installedPath(), 'offlineqa_package_still_installed');
    });
  }

  receipt.passed = !receipt.failure && receipt.checks.length === 9 && Object.values(receipt.cleanup).every(Boolean);
  await writeFile(join(output, 'result.json'), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ passed: receipt.passed, checks: receipt.checks.length, failure: receipt.failure ?? null }));
  if (!receipt.passed) process.exitCode = 1;
}

main().catch(error => {
  console.error(error instanceof QaError ? error.message : 'invalid_arguments_or_qa_setup');
  process.exitCode = 1;
});
