/**
 * Browser acceptance for the EU Safety Gate weekly report path.
 *
 * Drives the normal production Web entry and a loopback API, opens the recall
 * dialog, reads the official weekly-report index, selects one report, checks
 * the rendered report/alert dates, and opens the saved XML evidence.
 *
 * Usage: node scripts/safety_gate_weekly_browser_qa.mjs --chrome <Chrome executable>
 *   --origin http://127.0.0.1:<port> --output .artifacts/<new-slot>
 *   [--reference Report-2021-15] [--expected-date 2021-04-16] [--expected-alerts 45]
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const project = resolve(import.meta.dirname, '..');
const timeoutMs = 15000;
const queryBudgetMs = 240000;
const emptyDateText = '来源未标明';

const usage = `Usage: node scripts/safety_gate_weekly_browser_qa.mjs --chrome <Chrome executable> --origin http://127.0.0.1:<port> --output .artifacts/<new-slot> [--reference Report-YYYY-NN] [--expected-date YYYY-MM-DD] [--expected-alerts N]
Requires a running production Web build and an isolated loopback API that can reach the
official weekly-report index. Starts an isolated headless browser with a fresh profile.`;

class AuditError extends Error {}

function ensure(condition, code) {
  if (!condition) throw new AuditError(code);
}

async function until(read, code, budget = timeoutMs) {
  const deadline = Date.now() + budget;
  do {
    const value = await read();
    if (value) return value;
    await delay(100);
  } while (Date.now() < deadline);
  throw new AuditError(code);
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

function setSelectValue(labelText) {
  const label = [...document.querySelectorAll('label')].find(node => node.textContent.includes(labelText));
  const select = label?.querySelector('select');
  if (!select) return null;
  const option = [...select.options].find(item => item.textContent.startsWith(select.dataset.wanted));
  if (!option) return null;
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
  setter.call(select, option.value);
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return { value: option.value, text: option.textContent.trim() };
}

function setInputValue(labelText, value) {
  const label = [...document.querySelectorAll('label')].find(node => node.textContent.includes(labelText));
  const input = label?.querySelector('input');
  if (!input) return false;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

function readStatus() {
  const node = [...document.querySelectorAll('p[role=status]')]
    .find(candidate => candidate.textContent.trim().startsWith('索引状态 '));
  return node ? node.textContent.trim() : '';
}

function readReportHeading() {
  const node = [...document.querySelectorAll('#safety-gate-title ~ h4, .safety-gate-panel h4')]
    .find(candidate => candidate.textContent.includes('Report-'));
  return node ? node.textContent.trim() : '';
}

function readReportMeta() {
  const node = [...document.querySelectorAll('.safety-gate-panel p')]
    .find(candidate => candidate.textContent.startsWith('周报发布日期 '));
  return node ? node.textContent.trim() : '';
}

function readAlerts() {
  return [...document.querySelectorAll('.safety-gate-panel article.recall-product')].map(node => {
    const heading = node.querySelector('h4')?.textContent.trim() || '';
    const published = [...node.querySelectorAll('p')]
      .map(item => item.textContent.trim())
      .find(text => text.startsWith('告警发布日期 ')) || '';
    return { heading, published };
  });
}

function pageButtonState(text) {
  const button = [...document.querySelectorAll('.safety-gate-panel button')]
    .find(node => node.textContent.trim() === text);
  return button ? [...button.attributes].some(attribute => attribute.name === 'disabled') : null;
}

function expandEvidence() {
  const section = [...document.querySelectorAll('.safety-gate-panel section.recall-evidence')]
    .find(node => (node.querySelector('h4')?.textContent || '').includes('原件'));
  if (!section) return 0;
  let opened = 0;
  for (const details of [...section.querySelectorAll('details')]) {
    if (opened >= 40) break;
    if (!details.open) { details.querySelector('summary')?.click(); opened += 1; }
  }
  return opened;
}

function readEvidence() {
  const section = [...document.querySelectorAll('.safety-gate-panel section.recall-evidence')]
    .find(node => (node.querySelector('h4')?.textContent || '').includes('原件'));
  if (!section) return null;
  const text = section.innerText;
  const all = section.textContent;
  return {
    parser: text.match(/Parser ([^\s·]+)/)?.[1] || '',
    observed: text.match(/观察时间 ([0-9T:.+-]+)/)?.[1] || '',
    hash: all.match(/\b[0-9a-f]{64}\b/)?.[0] || '',
    license: all.includes('CC0') ? 'CC0' : '',
    bodyChars: Number((text.match(/完整官方XML纯文本 ([\d,]+) 字符/)?.[1] || '0').replaceAll(',', '')),
    textLength: text.length,
  };
}

function readError() {
  const node = [...document.querySelectorAll('.safety-gate-panel [role=alert], .safety-gate-panel .inline-error')]
    .find(candidate => candidate.textContent.trim());
  return node ? node.textContent.trim().slice(0, 400) : '';
}

function consentVisible() {
  return [...document.querySelectorAll('.safety-gate-panel section.recall-mode-notice h4')]
    .some(node => node.textContent.includes('是否允许本次读取对应历史'));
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

async function connect(endpoint, onEvent) {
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
    if (message.id === undefined) { onEvent?.(message); return; }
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

async function main() {
  const { values } = parseArgs({ options: {
    chrome: { type: 'string' }, origin: { type: 'string' }, output: { type: 'string' },
    reference: { type: 'string', default: 'Report-2021-15' },
    'expected-date': { type: 'string', default: '2021-04-16' },
    'expected-alerts': { type: 'string', default: '45' },
    help: { type: 'boolean' },
  } });
  if (values.help) { console.log(usage); return; }
  ensure(values.chrome && values.origin && values.output, usage);
  const origin = new URL(values.origin);
  ensure(origin.protocol === 'http:' && origin.hostname === '127.0.0.1' && !origin.username
    && !origin.password && origin.pathname === '/' && !origin.search && !origin.hash, 'origin_must_be_loopback_root');
  const output = resolve(values.output);
  ensure(output.startsWith(join(project, '.artifacts') + '\\'), 'output_must_be_artifacts_child');
  const existing = await lstat(output).catch(() => null);
  ensure(!existing, 'output_already_exists');
  await mkdir(output);
  const expectedAlerts = Number(values['expected-alerts']);
  ensure(Number.isInteger(expectedAlerts) && expectedAlerts > 0, 'invalid_expected_alerts');

  const report = {
    schema: 'safety-gate-weekly-browser-qa@1',
    startedAt: new Date().toISOString(),
    target: 'production-web-loopback',
    reference: values.reference,
    checks: [],
    failures: [],
    timings: {},
    consoleErrors: [],
    pageErrors: [],
    status: 'running',
  };
  const persist = () => writeFile(join(output, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  const pass = (name, detail = '') => {
    report.checks.push({ name, ok: true, detail });
    console.log(JSON.stringify({ check: name, ok: true }));
  };
  const fail = (name, detail) => {
    report.checks.push({ name, ok: false, detail });
    report.failures.push({ name, detail });
    console.log(JSON.stringify({ check: name, ok: false, detail }));
  };
  const stage = async (name, action) => {
    const started = Date.now();
    try {
      return await action();
    } finally {
      report.timings[name] = Date.now() - started;
      await persist();
    }
  };

  const browser = await startChromium(values.chrome, output);
  let cdp;
  let socketClosed = false;
  try {
    cdp = await connect(await browser.endpoint(), message => {
      if (message.method === 'Runtime.exceptionThrown') {
        report.pageErrors.push(String(message.params?.exceptionDetails?.exception?.description || message.params?.exceptionDetails?.text || 'exception').slice(0, 300));
      } else if (message.method === 'Runtime.consoleAPICalled' && message.params?.type === 'error') {
        report.consoleErrors.push((message.params.args || []).map(item => item.value ?? item.description ?? item.type).join(' ').slice(0, 300));
      } else if (message.method === 'Log.entryAdded' && message.params?.entry?.level === 'error') {
        report.consoleErrors.push(String(message.params.entry.text).slice(0, 300));
      }
    });
    await cdp.call('Page.enable');
    await cdp.call('Runtime.enable');
    await cdp.call('Log.enable');

    report.browser = await cdp.evaluate('navigator.userAgent');
    await stage('navigate_sources', async () => {
      const response = await cdp.call('Page.navigate', { url: `${origin.origin}/#/sources` });
      ensure(!response.errorText, 'web_navigation_failed');
      await until(() => pageFunction(cdp, (wanted) => location.origin === wanted
        && document.readyState === 'complete'
        && document.querySelector('.connection.connected')?.textContent.trim() === 'API 已连接'
        && document.querySelector('.page-heading h1')?.textContent.trim() === '来源与证据',
      origin.origin), 'sources_view_not_ready', 60000);
    });
    pass('open_sources_view');

    await stage('open_recall_dialog', async () => {
      ensure(await pageFunction(cdp, openControl, 'button[data-recall-entry]'), 'recall_entry_missing');
      await until(() => cdp.evaluate('Boolean(document.querySelector("dialog[open].recall-dialog"))'), 'recall_dialog_not_open');
    });
    pass('open_recall_dialog');

    await stage('open_safety_gate', async () => {
      ensure(await pageFunction(cdp, openControl, 'dialog[open].recall-dialog button', 'EU Safety Gate 周报'), 'safety_gate_tab_missing');
      await until(() => pageFunction(cdp, checkVisible, '#safety-gate-title', 'Safety Gate 欧盟周报'), 'safety_gate_panel_missing');
    });
    pass('open_safety_gate_panel');

    const index = await stage('read_index', async () => {
      ensure(await pageFunction(cdp, openControl, '.safety-gate-panel button', '在线读取周报索引'), 'index_button_missing');
      await until(() => cdp.evaluate('Boolean(document.querySelector(".safety-gate-panel p[role=status]"))'), 'index_progress_missing');
      const status = await until(async () => {
        const text = await pageFunction(cdp, readStatus);
        if (text) return text;
        ensure(!await pageFunction(cdp, consentVisible), 'index_consent_required');
        return '';
      }, 'index_status_timeout', queryBudgetMs);
      const matches = status.match(/索引状态 ([A-Z_]+) · 共 ([\d,]+) 份周报 · 核验时间 (\S+) · 快照观察时间 (\S+)/);
      ensure(matches, 'index_status_shape_changed:' + status.slice(0, 160));
      return { state: matches[1], count: Number(matches[2].replaceAll(',', '')), verifiedAt: matches[3], observedAt: matches[4], raw: status };
    });
    ensure(index.state === 'LIVE', 'index_not_live:' + index.state);
    ensure(index.count >= 1000, 'index_suspiciously_small:' + index.count);
    pass('read_official_index', JSON.stringify({ count: index.count, verifiedAt: index.verifiedAt }));

    const option = await stage('select_report', async () => {
      await cdp.evaluate('document.querySelector(".safety-gate-panel select").dataset.wanted = ' + JSON.stringify(values.reference));
      const chosen = await pageFunction(cdp, setSelectValue, '官方周报');
      ensure(chosen, 'report_option_missing:' + values.reference);
      return chosen;
    });
    ensure(option.text.includes(values['expected-date']), 'published_date_changed:' + option.text);
    pass('select_report_from_index', option.text);

    const meta = await stage('query_report', async () => {
      ensure(await pageFunction(cdp, openControl, '.safety-gate-panel button', '在线核验所选周报'), 'report_submit_missing');
      const heading = await until(async () => {
        const text = await pageFunction(cdp, readReportHeading);
        if (text.includes(values.reference) && text.includes('LIVE')) return text;
        ensure(!await pageFunction(cdp, consentVisible), 'report_consent_required');
        const error = await pageFunction(cdp, readError);
        ensure(!error, 'report_failed:' + error);
        return '';
      }, 'report_heading_timeout', queryBudgetMs);
      const text = await until(async () => {
        const value = await pageFunction(cdp, readReportMeta);
        return value.includes('周报发布日期 ' + values['expected-date']) ? value : '';
      }, 'report_meta_timeout');
      return { heading, meta: text };
    });
    ensure(meta.meta.includes(`本周报共 ${expectedAlerts} 条告警`), 'report_alert_count_changed:' + meta.meta);
    pass('open_selected_report', meta.heading);

    const alerts = await stage('collect_dates', async () => {
      ensure(await pageFunction(cdp, setInputValue, '在当前周报原文中筛选', ''), 'filter_input_missing');
      await until(async () => (await pageFunction(cdp, readAlerts)).length > 0, 'alerts_not_rendered');
      const collected = [];
      for (let page = 0; page < 20; page += 1) {
        const rows = await pageFunction(cdp, readAlerts);
        collected.push(...rows);
        const nextDisabled = await pageFunction(cdp, pageButtonState, '下一页告警');
        if (nextDisabled === null || nextDisabled) break;
        ensure(await pageFunction(cdp, openControl, '.safety-gate-panel button', '下一页告警'), 'next_page_missing');
        await until(async () => {
          const next = await pageFunction(cdp, readAlerts);
          return next.length > 0 && next[0].heading !== rows[0].heading;
        }, 'alerts_not_rendered_after_page');
      }
      return collected;
    });
    ensure(alerts.length === expectedAlerts, `alert_rows_changed:${alerts.length}`);
    const emptyRow = alerts.find(row => row.heading.startsWith('A11/00026/21'));
    const datedRow = alerts.find(row => row.heading.startsWith('A12/00490/21'));
    ensure(emptyRow, 'empty_date_alert_missing');
    ensure(emptyRow.published.includes(emptyDateText), 'empty_date_not_rendered:' + emptyRow.published);
    ensure(datedRow, 'dated_alert_missing');
    ensure(datedRow.published.includes('2021-04-08'), 'known_date_changed:' + datedRow.published);
    pass('verify_alert_dates', JSON.stringify({ rows: alerts.length, empty: emptyRow.published, known: datedRow.published }));

    const evidence = await stage('open_evidence', async () => {
      ensure(await pageFunction(cdp, openControl, '.safety-gate-panel button', '查看所选周报原始证据'), 'evidence_button_missing');
      await until(async () => Boolean(await pageFunction(cdp, readEvidence)), 'evidence_not_rendered', 60000);
      for (let round = 0; round < 8; round += 1) { await pageFunction(cdp, expandEvidence); await delay(150); }
      const value = await until(async () => {
        const found = await pageFunction(cdp, readEvidence);
        const labels = await pageFunction(cdp, () => (document.querySelector('.safety-gate-panel section.recall-evidence')?.textContent || '').includes('raw_hash'));
        return found && found.parser && found.observed && found.bodyChars > 40000 && labels ? { ...found, labels } : null;
      }, 'evidence_not_rendered', 30000).catch(async error => {
        const tail = await pageFunction(cdp, () => (document.querySelector('.safety-gate-panel')?.innerText || '').slice(-400));
        throw new AuditError(error.message + ':' + JSON.stringify(tail));
      });
      return value;
    });
    ensure(evidence.bodyChars > 40000, 'evidence_body_too_short:' + evidence.bodyChars);
    pass('open_saved_evidence', JSON.stringify({ hash: evidence.hash, parser: evidence.parser, license: evidence.license.slice(0, 80), bodyChars: evidence.bodyChars }));

    report.index = index;
    report.option = option;
    report.reportMeta = meta;
    report.alertRows = alerts.length;
    report.evidence = evidence;
    report.status = 'passed';
  } catch (error) {
    report.status = 'failed';
    report.error = { type: error.constructor.name, message: String(error.message || error).slice(0, 800) };
    report.errorText = cdp ? await pageFunction(cdp, readError).catch(() => '') : '';
    throw error;
  } finally {
    try {
      await persist();
    } finally {
      cdp?.close();
      socketClosed = true;
      report.browserClosed = await browser.close();
      report.socketClosed = socketClosed;
      report.finishedAt = new Date().toISOString();
      await persist();
    }
  }
}

main().catch(error => {
  console.error(JSON.stringify({ passed: false, error: error.message }));
  process.exitCode = 1;
});










