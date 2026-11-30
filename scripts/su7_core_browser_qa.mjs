/**
 * SU7 core business-path browser QA against a private loopback fixture.
 *
 * Covers the synthetic account, the first-generation SU7 Max 20-inch wheel
 * fitment, the byte-pinned official PDF evidence, garage save/read-back,
 * two same-size Pirelli SKUs in comparison, a saved watch, an enabled size
 * interest and the controlled change notification.
 *
 * Usage: node scripts/su7_core_browser_qa.mjs --chrome <Chrome> --origin http://127.0.0.1:<port>
 *   --fixture http://127.0.0.1:<port> --output .artifacts/<new-slot>/result.json
 */
import { spawn } from 'node:child_process';
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const project = resolve(import.meta.dirname, '..');
const timeoutMs = 15000;
const longMs = 120000;
const account = 'dialog.account-dialog';
const saveDialog = 'dialog[aria-label="将所选配置存入车库"]';
const evidencePanel = 'aside[aria-label="证据检查器"]';
const interestDialog = 'dialog.interest-dialog';
const pdfBytes = '3,240,150';
const pdfHash = '0ab998099f84760224071ba9fbefee9c61650d44b994fc82979bed76e086c60f';

const usage = `Usage: node scripts/su7_core_browser_qa.mjs --chrome <Chrome> --origin http://127.0.0.1:<port> --fixture http://127.0.0.1:<port> --output .artifacts/<new-slot>/result.json
Requires a running production Web build pointed at the private SU7 fixture API.`;

class AuditError extends Error {}

function ensure(condition, code) {
  if (!condition) throw new AuditError(code);
}

async function until(read, code, budget = timeoutMs) {
  const deadline = Date.now() + budget;
  do {
    let value = null;
    try {
      value = await read();
    } catch (error) {
      // A hash navigation can destroy the execution context between polls.
      const transient = error.message.startsWith('browser_evaluation_failed')
        || error.message.startsWith('cdp_rejected_Runtime') || error.message === 'cdp_socket_unavailable';
      if (!transient) throw error;
    }
    if (value) return value;
    await delay(100);
  } while (Date.now() < deadline);
  throw new AuditError(code);
}

async function pageFunction(cdp, fn, ...args) {
  try {
    return await cdp.evaluate(`(${fn})(${args.map(arg => JSON.stringify(arg)).join(',')})`);
  } catch (error) {
    throw new AuditError(error.message + ':' + fn.toString().replace(/\s+/g, ' ').slice(0, 70));
  }
}

function visible(node) {
  return Boolean(node && node.getClientRects().length && getComputedStyle(node).visibility === 'visible');
}

function clickText(scope, text) {
  const root = scope ? document.querySelector(scope) : document;
  if (!root) return false;
  const shown = item => Boolean(item && item.getClientRects().length && getComputedStyle(item).visibility === 'visible');
  const nodes = [...root.querySelectorAll('button, a, [role=button]')];
  const node = nodes.find(item => shown(item) && !item.disabled && (
    item.textContent.replace(/\s+/g, ' ').trim().includes(text) || (item.getAttribute('aria-label') || '').includes(text)));
  if (!node) return false;
  node.focus({ preventScroll: true });
  node.click();
  return true;
}

function seeText(selector, text, scope) {
  const root = scope ? document.querySelector(scope) : document;
  if (!root) return false;
  return [...root.querySelectorAll(selector)].some(node => visible(node) && node.textContent.includes(text));
}

function chooseOption(scope, labelText, matchText) {
  const root = scope ? document.querySelector(scope) : document;
  if (!root) return false;
  const label = [...root.querySelectorAll('label')].find(item => item.textContent.includes(labelText));
  const select = label?.querySelector('select');
  if (!select) return false;
  const option = [...select.options].find(item => item.textContent.includes(matchText));
  if (!option) return false;
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
  setter.call(select, option.value);
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return option.textContent.trim();
}

function setInput(labelText, value, scope) {
  const root = scope ? document.querySelector(scope) : document;
  if (!root) return false;
  const label = [...root.querySelectorAll('label')].find(item => item.textContent.includes(labelText));
  const input = label?.querySelector('input');
  if (!input) return false;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

function clickCheckbox(labelText, scope) {
  const root = scope ? document.querySelector(scope) : document;
  if (!root) return false;
  const label = [...root.querySelectorAll('label')].find(item => item.textContent.includes(labelText));
  const input = label?.querySelector('input[type=checkbox]');
  if (!input) return false;
  if (!input.checked) input.click();
  return input.checked;
}

async function startChromium(executable, output) {
  const profile = join(output, 'profile');
  await mkdir(profile, { recursive: true });
  const child = spawn(executable, [
    '--headless', '--window-size=1440,1000', '--user-data-dir=' + profile,
    '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-breakpad', '--disable-crash-reporter',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', 'about:blank',
  ], { cwd: output, windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  let browserPort;
  let failed = false;
  const finished = new Promise(resolveExit => {
    child.once('error', () => { failed = true; resolveExit(); });
    child.once('exit', resolveExit);
  });
  let tail = '';
  child.stderr.setEncoding('utf8').on('data', chunk => {
    tail = (tail + chunk).slice(-4096);
    browserPort ??= Number(tail.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\/devtools\/browser\//)?.[1]) || undefined;
  });
  return {
    async endpoint() {
      const port = await until(async () => {
        ensure(!failed && child.exitCode === null && child.signalCode === null, 'chromium_exited_before_cdp');
        if (browserPort) return browserPort;
        try {
          return Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0]);
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
          return 0;
        }
      }, 'chromium_cdp_start_timeout');
      const target = await until(async () => {
        const response = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(2000) }).catch(() => null);
        if (!response?.ok) return false;
        return (await response.json()).find(item => item.type === 'page' && item.url === 'about:blank');
      }, 'chromium_cdp_targets_unavailable');
      ensure(target?.webSocketDebuggerUrl, 'chromium_qa_tab_not_found');
      const endpoint = new URL(target.webSocketDebuggerUrl);
      ensure(endpoint.protocol === 'ws:' && endpoint.hostname === '127.0.0.1' && Number(endpoint.port) === port
        && endpoint.pathname.startsWith('/devtools/page/'), 'chromium_cdp_target_invalid');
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
  await until(() => socket.readyState >= WebSocket.OPEN, 'cdp_socket_open_timeout');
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
  return {
    call(method, params = {}) {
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
    },
    async evaluate(expression) {
      const result = await this.call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      ensure(!result.exceptionDetails, 'browser_evaluation_failed');
      return result.result.value;
    },
    close: () => socket.close(),
  };
}

async function main() {
  const { values } = parseArgs({ options: {
    chrome: { type: 'string' }, origin: { type: 'string' }, fixture: { type: 'string' },
    output: { type: 'string' }, help: { type: 'boolean' },
  } });
  if (values.help) { console.log(usage); return; }
  ensure(values.chrome && values.origin && values.fixture && values.output, usage);
  const origin = new URL(values.origin);
  ensure(origin.protocol === 'http:' && origin.hostname === '127.0.0.1' && origin.pathname === '/', 'origin_must_be_loopback_root');
  const output = resolve(values.output);
  ensure(output.startsWith(join(project, '.artifacts') + '\\'), 'output_must_be_artifacts_child');
  ensure(!await lstat(output).then(() => true, () => false), 'output_already_exists');
  await mkdir(dirname(output), { recursive: true });

  const receipt = { schema: 'su7-core-browser-qa@1', startedAt: new Date().toISOString(), checks: [], steps: [], status: 'running' };
  const persist = () => writeFile(output, JSON.stringify(receipt, null, 2) + '\n');
  const check = (name, detail = '') => {
    receipt.checks.push({ name, ok: true, detail });
    console.log(JSON.stringify({ check: name, ok: true }));
  };
  const step = async (name, action) => {
    receipt.steps.push({ name, startedAt: new Date().toISOString() });
    await persist();
    try {
      return await action();
    } catch (error) {
      receipt.steps[receipt.steps.length - 1].error = String(error.message || error);
      throw error;
    }
  };

  const browser = await startChromium(values.chrome, dirname(output));
  let cdp;
  try {
    cdp = await connect(await browser.endpoint());
    await cdp.call('Page.enable');
    await cdp.call('Runtime.enable');
    const username = 'qa-su7-' + crypto.randomUUID().slice(0, 8);
    receipt.account = username;

    await step('open workbench', async () => {
      const response = await cdp.call('Page.navigate', { url: `${origin.origin}/#/query` });
      ensure(!response.errorText, 'web_navigation_failed');
      await until(() => pageFunction(cdp, (wanted) => location.origin === wanted && document.readyState === 'complete'
        && document.querySelector('.connection.connected')?.textContent.trim() === 'API 已连接', origin.origin), 'workbench_not_ready', longMs);
    });

    await step('register synthetic account', async () => {
      ensure(await pageFunction(cdp, clickText, '.topbar', '打开本机账户'), 'account_entry_missing');
      await until(() => pageFunction(cdp, (selector) => Boolean(document.querySelector(selector)), account), 'account_dialog_missing');
      ensure(await pageFunction(cdp, clickText, account, '注册新账户'), 'register_toggle_missing');
      ensure(await pageFunction(cdp, setInput, '用户名', username, account), 'username_field_missing');
      ensure(await pageFunction(cdp, setInput, '密码', 'Qa-' + username, account), 'password_field_missing');
      ensure(await pageFunction(cdp, clickText, account, '注册并登录'), 'register_submit_missing');
      await until(() => pageFunction(cdp, (selector, name) => {
        const dialog = document.querySelector(selector);
        return Boolean(dialog && dialog.textContent.includes('@' + name));
      }, account, username), 'account_not_registered', longMs);
      ensure(await pageFunction(cdp, clickText, account, '关闭账户窗口'), 'account_close_missing');
    });
    check('synthetic_account_registered', username);

    await step('select su7 fitment', async () => {
      ensure(await pageFunction(cdp, clickText, 'nav[aria-label="主导航"]', '车型'), 'vehicles_nav_missing');
      await until(() => pageFunction(cdp, (selector) => Boolean(document.querySelector(selector)), '.vehicle-query-panel'), 'vehicles_view_missing');
      await until(() => pageFunction(cdp, () => (document.querySelector('.vehicle-query-controls select')?.options.length || 0) > 0), 'vehicle_catalog_empty', longMs);
      const vehicle = await pageFunction(cdp, chooseOption, '.vehicle-query-controls', '车型 / 代际', 'SU7');
      if (!vehicle) { const options = await pageFunction(cdp, () => [...(document.querySelector('.vehicle-query-controls select')?.options || [])].map(item => item.textContent.trim())); ensure(false, 'su7_option_missing:' + JSON.stringify(options)); }
      ensure(await pageFunction(cdp, clickText, '.vehicle-query-controls', '在线核验配置'), 'vehicle_query_button_missing');
      await until(() => pageFunction(cdp, (selector) => Boolean(document.querySelector(selector)), '.vehicle-fitment-panel'), 'fitment_panel_missing', longMs);
      const trim = await pageFunction(cdp, chooseOption, '.vehicle-filters', '车辆版本', 'Max');
      ensure(trim, 'max_trim_missing');
      const wheelTexts = await pageFunction(cdp, () => {
        const label = [...document.querySelectorAll('.vehicle-filters label')].find(node => node.textContent.includes('官方可用轮毂配置'));
        return label ? [...label.querySelectorAll('option')].map(node => node.textContent.trim()) : [];
      });
      const wheel = await pageFunction(cdp, chooseOption, '.vehicle-filters', '官方可用轮毂配置', '20英寸运动')
        || await pageFunction(cdp, chooseOption, '.vehicle-filters', '官方可用轮毂配置', '20');
      ensure(wheel, 'sport_wheel_option_missing:' + JSON.stringify(wheelTexts));
      const axles = await until(() => pageFunction(cdp, () => {
        const rows = [...document.querySelectorAll('.fitment-card .axle-card')]
          .map(node => [node.querySelector('.axle-label')?.textContent.trim(), node.querySelector('.axle-size')?.textContent.trim()]);
        return rows.length === 2 && rows[0][1] === '245/40R20' && rows[1][1] === '265/40R20' ? rows : null;
      }), 'axle_sizes_changed', longMs).catch(async error => {
        const rows = await pageFunction(cdp, () => [...document.querySelectorAll('.fitment-card .axle-card')]
          .map(node => [node.querySelector('.axle-label')?.textContent.trim(), node.querySelector('.axle-size')?.textContent.trim()]));
        throw new AuditError(error.message + ':' + JSON.stringify({ wheel, wheelTexts, rows }));
      });
      receipt.vehicle = { trim, wheel, axles };
    });
    check('su7_axles', JSON.stringify(receipt.vehicle.axles));

    await step('read official pdf evidence', async () => {
      ensure(await pageFunction(cdp, clickText, '.fitment-evidence-actions', '查看车型原始证据'), 'vehicle_evidence_button_missing');
      await until(() => pageFunction(cdp, (selector, size, hash) => {
        const panel = document.querySelector(selector);
        return Boolean(panel && panel.textContent.includes(size) && panel.textContent.includes(hash));
      }, evidencePanel, pdfBytes, pdfHash), 'vehicle_evidence_mismatch', longMs);
      ensure(await pageFunction(cdp, clickText, evidencePanel, '关闭车型原件'), 'vehicle_evidence_close_missing');
    });
    check('official_pdf_bytes_and_hash', pdfBytes + ' ' + pdfHash.slice(0, 16) + '…');

    await step('save fitment to garage', async () => {
      ensure(await pageFunction(cdp, clickText, '.fitment-evidence-actions', '将此配置存入车库'), 'save_fitment_button_missing');
      await until(() => pageFunction(cdp, (selector) => Boolean(document.querySelector(selector)), saveDialog), 'save_dialog_missing');
      ensure(await pageFunction(cdp, setInput, '车辆昵称', 'QA SU7 Max 20', saveDialog), 'nickname_missing');
      ensure(await pageFunction(cdp, clickText, saveDialog, '保存到我的车库'), 'save_submit_missing');
      await until(() => pageFunction(cdp, () => location.hash.includes('/garage') && Boolean(document.querySelector('.garage-workspace'))), 'garage_not_opened', longMs);
      await until(() => pageFunction(cdp, () => [...document.querySelectorAll('.garage-card h3')].some(node => node.textContent.includes('QA SU7 Max 20'))), 'garage_record_missing', longMs);
      const values = await until(() => pageFunction(cdp, () => {
        const card = [...document.querySelectorAll('.garage-card')].find(node => node.textContent.includes('QA SU7 Max 20'));
        return card ? [...card.querySelectorAll('.axle-size')].map(node => node.textContent.trim()) : null;
      }), 'garage_axles_missing', longMs);
      ensure(values.includes('245/40R20') && values.includes('265/40R20'), 'garage_axles_changed:' + JSON.stringify(values));
      receipt.garage = values;
    });
    check('garage_save_and_readback', JSON.stringify(receipt.garage));

    await step('query pirelli 265/40R21', async () => {
      ensure(await pageFunction(cdp, clickText, 'nav[aria-label="主导航"]', '查询'), 'query_nav_missing');
      await until(() => pageFunction(cdp, () => Boolean(document.querySelector('.query-panel'))), 'query_panel_missing');
      ensure(await pageFunction(cdp, setInput, '轮胎尺寸', '265/40ZR21', '.query-panel'), 'size_input_missing');
      ensure(await pageFunction(cdp, chooseOption, '.query-panel', '来源地区', '全部地区'), 'region_option_missing');
      const model = await pageFunction(cdp, chooseOption, '.query-panel', '轮胎型号', 'P ZERO');
      ensure(model, 'pirelli_model_missing');
      ensure(await pageFunction(cdp, clickText, '.query-panel', '查询轮胎'), 'query_submit_missing');
      await until(() => pageFunction(cdp, () => [...document.querySelectorAll('.source-result .tag')]
        .some(node => /实时核验|LIVE|在线/.test(node.textContent)) && document.querySelectorAll('.variant-card').length > 0), 'query_results_missing', longMs);
      const cards = await pageFunction(cdp, () => [...document.querySelectorAll('.variant-card')].map(node => node.innerText));
      ensure(cards.length >= 2, 'too_few_variants:' + cards.length);
      const known = cards.filter(text => text.includes('3791000') || text.includes('3973300'));
      ensure(known.length === 2, 'same_size_skus_missing:' + cards.join(' | ').slice(0, 400));
      receipt.query = { model, cards: cards.length, skus: known.map(text => text.match(/3791000|3973300/)[0]) };
    });
    check('same_size_two_skus', JSON.stringify(receipt.query.skus));

    await step('compare two skus', async () => {
      const selected = await pageFunction(cdp, () => {
        const cards = [...document.querySelectorAll('.variant-card')];
        const wanted = cards.filter(node => /3791000|3973300/.test(node.innerText));
        let count = 0;
        for (const card of wanted) {
          const box = card.querySelector('input[type=checkbox]');
          if (box && !box.checked) { box.click(); count += 1; }
        }
        return count;
      });
      ensure(selected === 2, 'selection_count:' + selected);
      ensure(await pageFunction(cdp, () => Boolean(document.querySelector('[data-query-selection-add]'))), 'selection_add_missing');
      ensure(await pageFunction(cdp, () => { const button = document.querySelector('[data-query-selection-add]'); if (!button || button.disabled) return false; button.click(); return true; }), 'selection_add_disabled');
      ensure(await pageFunction(cdp, clickText, 'nav[aria-label="主导航"]', '比较'), 'compare_nav_missing');
      await until(() => pageFunction(cdp, () => document.querySelectorAll('.compare-chip').length === 2), 'compare_chips_missing');
      const chips = await pageFunction(cdp, () => [...document.querySelectorAll('.compare-chip')].map(node => node.textContent.trim()));
      ensure(chips.every(text => text.includes('265/40')), 'compare_sizes_changed:' + JSON.stringify(chips));
      receipt.compare = chips;
    });
    check('compare_two_same_size_skus', JSON.stringify(receipt.compare));

    await step('save watch', async () => {
      ensure(await pageFunction(cdp, clickText, 'nav[aria-label="主导航"]', '查询'), 'query_nav_missing');
      await until(() => pageFunction(cdp, () => document.querySelectorAll('.variant-card').length > 0), 'query_cards_missing');
      const target = await pageFunction(cdp, () => {
        const cards = [...document.querySelectorAll('.variant-card')];
        const card = cards.find(node => /3791000|3973300/.test(node.innerText)) || cards[0];
        const button = card?.querySelector('button.bookmark-button');
        if (!button) return null;
        button.click();
        return card.innerText.slice(0, 120);
      });
      ensure(target, 'watch_button_missing');
      ensure(await pageFunction(cdp, clickText, 'nav[aria-label="主导航"]', '我的关注'), 'watch_nav_missing');
      await until(() => pageFunction(cdp, () => document.querySelectorAll('.watch-section .variant-card').length > 0), 'watch_list_missing', longMs);
      const watched = await pageFunction(cdp, () => [...document.querySelectorAll('.watch-section .variant-card')].map(node => node.innerText).join(' | '));
      ensure(watched.includes('265/40R21'), 'watch_size_missing:' + watched.slice(0, 200));
      receipt.watch = watched.slice(0, 200);
    });
    check('watch_spec_readback');

    await step('create size interest', async () => {
      ensure(await pageFunction(cdp, clickText, '.interest-center', '新建兴趣关注'), 'interest_new_missing');
      await until(() => pageFunction(cdp, (selector) => Boolean(document.querySelector(selector)), interestDialog), 'interest_dialog_missing');
      ensure(await pageFunction(cdp, setInput, '兴趣名称', 'SU7 后轴 265/40ZR21', interestDialog), 'interest_name_missing');
      const kind = await pageFunction(cdp, chooseOption, interestDialog, '关注类别', '尺寸');
      ensure(kind, 'interest_kind_missing');
      ensure(await pageFunction(cdp, setInput, '尺寸备选 1', '265/40ZR21', interestDialog), 'interest_size_missing');
      ensure(await pageFunction(cdp, clickCheckbox, '启用本人兴趣的新事件通知', interestDialog), 'interest_enable_missing');
      ensure(await pageFunction(cdp, clickText, interestDialog, '保存兴趣'), 'interest_save_missing');
      await until(() => pageFunction(cdp, (selector) => !document.querySelector(selector), interestDialog), 'interest_dialog_stuck', longMs);
      await until(() => pageFunction(cdp, () => document.querySelector('.interest-center')?.textContent.includes('SU7 后轴 265/40ZR21')), 'interest_record_missing', longMs);
    });
    check('size_interest_enabled');

    await step('controlled change notification', async () => {
      const advance = await fetch(values.fixture + '/fixture/advance', { method: 'POST', signal: AbortSignal.timeout(10000) });
      ensure(advance.ok, 'fixture_advance_failed');
      ensure(await pageFunction(cdp, clickText, 'nav[aria-label="主导航"]', '查询'), 'query_nav_missing');
      await until(() => pageFunction(cdp, () => Boolean(document.querySelector('.query-panel'))), 'query_panel_missing');
      ensure(await pageFunction(cdp, clickText, '.query-panel', '查询轮胎'), 'requery_submit_missing');
      await until(() => pageFunction(cdp, () => [...document.querySelectorAll('.source-result .tag')]
        .some(node => /实时核验|LIVE|在线/.test(node.textContent))), 'requery_result_missing', longMs);
      ensure(await pageFunction(cdp, clickText, 'nav[aria-label="主导航"]', '我的关注'), 'watch_nav_missing');
      await delay(500);
      ensure(await pageFunction(cdp, clickText, '.interest-center', '刷新兴趣与通知'), 'interest_refresh_missing');
      const notice = await until(() => pageFunction(cdp, () => {
        const heading = [...document.querySelectorAll('.interest-center .panel-title span')]
          .find(node => node.textContent.includes('私人兴趣通知'));
        const match = heading && heading.textContent.match(/私人兴趣通知 · (\d+)/);
        return match && Number(match[1]) > 0 ? match[1] : '';
      }), 'notification_missing', longMs);
      receipt.notifications = Number(notice);
    });
    check('controlled_change_notification');

    receipt.status = 'passed';
    receipt.finishedAt = new Date().toISOString();
    await persist();
  } catch (error) {
    receipt.status = 'failed';
    receipt.error = { type: error.constructor.name, message: String(error.message || error).slice(0, 500) };
    receipt.errorText = cdp ? await cdp.evaluate('document.querySelector("[role=alert], .inline-error")?.textContent?.trim()?.slice(0, 400) || ""').catch(() => '') : '';
    await persist();
    throw error;
  } finally {
    cdp?.close();
    receipt.browserClosed = await browser.close();
    receipt.finishedAt = new Date().toISOString();
    await persist();
  }
}

main().then(() => console.log(JSON.stringify({ passed: true }))).catch(error => {
  console.error(JSON.stringify({ passed: false, error: String(error.message || error) }));
  process.exitCode = 1;
});








