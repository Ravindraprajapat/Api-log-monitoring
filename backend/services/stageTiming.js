import { request as httpRequest } from 'http';
import { request as httpsRequest } from 'https';

const getStatus = (ms) => {
  if (ms === 0) return 'skipped';
  if (ms < 100) return 'ok';
  if (ms < 500) return 'slow';
  return 'failed';
};

export const measureStages = (url, timeoutMs = 5000) => {
  return new Promise((resolve) => {
    const parsed = new URL(url);
    const isHttps = parsed.protocol === 'https:';
    const requester = isHttps ? httpsRequest : httpRequest;

    const timing = {
      start: 0,
      dnsStart: 0, dnsEnd: 0,
      tcpStart: 0, tcpEnd: 0,
      requestSent: 0,
      firstByte: 0,
      responseEnd: 0,
    };

    const options = {
      hostname: parsed.hostname,
      port: parsed.port || (isHttps ? 443 : 80),
      path: parsed.pathname + parsed.search,
      method: 'GET',
      timeout: timeoutMs,
      headers: { 'User-Agent': 'APIMonitor/1.0' },
    };

    timing.start = Date.now();

    const req = requester(options, (res) => {
      timing.firstByte = Date.now();
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        timing.responseEnd = Date.now();

        const dns      = Math.max(0, timing.dnsEnd - timing.dnsStart);
        const tcp      = Math.max(0, timing.tcpEnd - timing.tcpStart);
        const server   = Math.max(0, timing.firstByte - (timing.tcpEnd || timing.start));
        const transfer = Math.max(0, timing.responseEnd - timing.firstByte);
        const total    = timing.responseEnd - timing.start;

        resolve({
          success: res.statusCode >= 200 && res.statusCode < 400,
          statusCode: res.statusCode,
          responseTime: total,
          failurePoint: null,
          stages: {
            dns:      { latency: dns,      status: getStatus(dns) },
            tcp:      { latency: tcp,      status: getStatus(tcp) },
            server:   { latency: server,   status: server > 2000 ? 'failed' : getStatus(server) },
            transfer: { latency: transfer, status: getStatus(transfer) },
          },
          error: res.statusCode >= 400 ? `HTTP ${res.statusCode}` : null,
        });
      });
    });

    req.on('socket', (socket) => {
      timing.dnsStart = Date.now();

      socket.on('lookup', (err) => {
        timing.dnsEnd = Date.now();
        timing.tcpStart = timing.dnsEnd;
        if (err) {
          req.destroy();
          resolve({
            success: false, statusCode: null,
            responseTime: Date.now() - timing.start,
            failurePoint: 'dns',
            stages: {
              dns:      { latency: timing.dnsEnd - timing.dnsStart, status: 'failed' },
              tcp:      { latency: 0, status: 'skipped' },
              server:   { latency: 0, status: 'skipped' },
              transfer: { latency: 0, status: 'skipped' },
            },
            error: `DNS lookup failed: ${err.message}`,
          });
        }
      });

      socket.on('connect', () => {
        timing.tcpEnd = Date.now();
        timing.requestSent = timing.tcpEnd;
        // if dns events didn't fire (cached), estimate
        if (!timing.dnsEnd) timing.dnsEnd = timing.tcpEnd;
      });

      socket.on('error', (err) => {
        const now = Date.now();
        const failAt = !timing.tcpEnd ? 'tcp' : 'server';
        resolve({
          success: false, statusCode: null,
          responseTime: now - timing.start,
          failurePoint: failAt,
          stages: {
            dns:      { latency: timing.dnsEnd ? timing.dnsEnd - timing.dnsStart : 0, status: timing.dnsEnd ? 'ok' : 'failed' },
            tcp:      { latency: timing.tcpEnd ? timing.tcpEnd - timing.tcpStart : now - timing.dnsEnd, status: failAt === 'tcp' ? 'failed' : 'ok' },
            server:   { latency: 0, status: failAt === 'server' ? 'failed' : 'skipped' },
            transfer: { latency: 0, status: 'skipped' },
          },
          error: err.message,
        });
      });
    });

    req.on('timeout', () => {
      req.destroy();
      const now = Date.now();
      const failAt = !timing.tcpEnd ? 'tcp' : !timing.firstByte ? 'server' : 'transfer';
      resolve({
        success: false, statusCode: null,
        responseTime: now - timing.start,
        failurePoint: failAt,
        stages: {
          dns:      { latency: timing.dnsEnd ? timing.dnsEnd - timing.dnsStart : 0, status: timing.dnsEnd ? 'ok' : 'skipped' },
          tcp:      { latency: timing.tcpEnd ? timing.tcpEnd - timing.tcpStart : 0, status: timing.tcpEnd ? 'ok' : 'failed' },
          server:   { latency: timing.firstByte ? timing.firstByte - timing.tcpEnd : now - (timing.tcpEnd || timing.start), status: failAt === 'server' ? 'failed' : timing.firstByte ? 'ok' : 'skipped' },
          transfer: { latency: timing.firstByte ? now - timing.firstByte : 0, status: failAt === 'transfer' ? 'failed' : 'skipped' },
        },
        error: 'Request timeout',
      });
    });

    req.on('error', (err) => {
      const now = Date.now();
      resolve({
        success: false, statusCode: null,
        responseTime: now - timing.start,
        failurePoint: 'dns',
        stages: {
          dns:      { latency: 0, status: 'failed' },
          tcp:      { latency: 0, status: 'skipped' },
          server:   { latency: 0, status: 'skipped' },
          transfer: { latency: 0, status: 'skipped' },
        },
        error: err.message,
      });
    });

    req.end();
  });
};
