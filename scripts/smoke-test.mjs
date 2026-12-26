// Serves the production build like Cloudflare does (`wrangler dev`) and checks that every path responds as expected and
// that the React components start in a browser. Run `npm run build` first; needs agent-browser on the PATH
// (`nix develop`).
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';

// not 8787, the default of `wrangler dev`: another project may be using it
const PORT = 8843;
const ORIGIN = `http://localhost:${PORT}`;
const START_TIMEOUT_MS = 60_000;
// agent-browser sends a command again after about 30 seconds without a response and then hangs, so stay below that
const BROWSER_TIMEOUT_MS = 20_000;
const SITE_NAME = 'なついろにっき。';

const PATHS = [
  { path: '/', status: 200, text: SITE_NAME },
  { path: '/smoke-test-not-found', status: 404, text: 'お探しのページが見つかりませんでした。' },
  { path: '/500', status: 200, text: 'サーバーエラーが発生しました。' },
  { path: '/manifest.json', status: 200, text: SITE_NAME },
  { path: '/robots.txt', status: 200, text: 'Sitemap:' },
  { path: '/sitemap-index.xml', status: 200, text: '<sitemapindex' },
];

// an older server left on the port would be tested in place of this build
const portInUse = await fetch(ORIGIN).then(
  () => true,
  () => false
);
if (portInUse) throw new Error(`port ${PORT} is already in use`);

const server = spawn('node_modules/.bin/wrangler', ['dev', '--port', `${PORT}`], {
  cwd: `${import.meta.dirname}/..`,
  // its own process group: wrangler leaves the processes it starts running when only it is stopped
  detached: true,
  stdio: ['ignore', 'inherit', 'inherit'],
});
const serverExit = once(server, 'exit');
serverExit.catch(() => {}); // a failed start is reported by waitForServer

const waitForServer = async () => {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (server.pid === undefined || server.exitCode !== null) throw new Error('the server exited early');
    try {
      await fetch(ORIGIN);
      return;
    } catch {
      await sleep(500);
    }
  }
  throw new Error('the server did not start in time');
};

const checkPath = async ({ path, status, text }) => {
  const response = await fetch(`${ORIGIN}${path}`);
  const ok = response.status === status && (await response.text()).includes(text);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${path} -> ${response.status} (expected ${status})`);
  return ok;
};

const browser = async (...args) => {
  const command = spawn('agent-browser', args, {
    env: {
      ...process.env,
      AGENT_BROWSER_SESSION: 'natsuiro-smoke-test',
      AGENT_BROWSER_DEFAULT_TIMEOUT: `${BROWSER_TIMEOUT_MS}`,
    },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  const [code] = await once(command, 'exit');
  return code === 0;
};

/** Astro removes the `ssr` attribute of an island once its component is running. */
const checkComponents = async () => {
  try {
    const started =
      (await browser('open', ORIGIN)) &&
      (await browser(
        'wait',
        '--fn',
        "document.querySelector('astro-island') !== null && document.querySelector('astro-island[ssr]') === null"
      ));
    if (!started) await browser('console');
    console.log(`${started ? 'OK  ' : 'FAIL'} the React components start`);
    return started;
  } finally {
    await browser('close');
  }
};

let passed = false;
try {
  await waitForServer();
  const responses = await Promise.all(PATHS.map(checkPath));
  const components = await checkComponents();
  passed = components && responses.every(Boolean);
} catch (error) {
  console.error(error);
} finally {
  if (server.pid !== undefined && server.exitCode === null) {
    process.kill(-server.pid);
    await serverExit;
  }
}

process.exit(passed ? 0 : 1);
