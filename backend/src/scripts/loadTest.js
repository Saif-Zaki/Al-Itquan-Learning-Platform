/**
 * Safe read-only load test helper for NFR-01 (<3s p95) and NFR-02 (500 concurrent users).
 * Usage:
 *   npm run test:load
 *   LOAD_URL=http://localhost:5000 CONCURRENCY=500 TOTAL=1000 node src/scripts/loadTest.js
 */
const baseUrl = (process.env.LOAD_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, '');
const targetPath = process.env.LOAD_PATH || '/api/health';
const concurrency = Math.max(1, Number(process.env.CONCURRENCY || 50));
const total = Math.max(concurrency, Number(process.env.TOTAL || 200));

const percentile = (sorted, p) => {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
};

async function run() {
  const url = `${baseUrl}${targetPath}`;
  console.info(`[load-test] ${total} GET requests to ${url} with concurrency=${concurrency}`);
  const latencies = [];
  let ok = 0;
  let failed = 0;
  let nextIndex = 0;
  const startedAt = performance.now();

  const worker = async () => {
    while (true) {
      const i = nextIndex;
      nextIndex += 1;
      if (i >= total) return;
      const t0 = performance.now();
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
        await res.arrayBuffer();
        const ms = performance.now() - t0;
        latencies.push(ms);
        if (res.ok) ok += 1;
        else failed += 1;
      } catch {
        failed += 1;
        latencies.push(performance.now() - t0);
      }
    }
  };

  await Promise.all(Array.from({ length: concurrency }, worker));
  const elapsedSec = (performance.now() - startedAt) / 1000;
  latencies.sort((a, b) => a - b);

  const p50 = percentile(latencies, 50);
  const p95 = percentile(latencies, 95);
  const p99 = percentile(latencies, 99);
  const rps = total / Math.max(elapsedSec, 0.001);

  console.table({
    total,
    ok,
    failed,
    concurrency,
    elapsedSeconds: elapsedSec.toFixed(2),
    requestsPerSec: rps.toFixed(1),
    p50Ms: p50.toFixed(1),
    p95Ms: p95.toFixed(1),
    p99Ms: p99.toFixed(1),
    maxMs: (latencies[latencies.length - 1] || 0).toFixed(1),
    nfr01PassUnder3s: p95 < 3000,
  });

  if (failed > 0 || p95 >= 3000) process.exitCode = 1;
}

run().catch((err) => {
  console.error('[load-test] error:', err.message);
  process.exit(1);
});
