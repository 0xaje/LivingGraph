import {performance} from 'node:perf_hooks';

const bounds = [.01, .05, .1, .25, .5, 1, 2, 5, 10];

export function serviceMetrics() {
  const completed = new Map();
  const buckets = new Array(bounds.length).fill(0);
  let total = 0;
  let seconds = 0;
  return {
    observe(response) {
      const start = performance.now();
      response.once('finish', () => {
        const elapsed = (performance.now() - start) / 1000;
        const status = `${Math.floor(response.statusCode / 100)}xx`;
        completed.set(status, (completed.get(status) ?? 0) + 1);
        total++;
        seconds += elapsed;
        bounds.forEach((bound, index) => { if (elapsed <= bound) buckets[index]++; });
      });
    },
    render({inFlight, overloads, syncErrors, index}) {
      const checkpointAge = index?.checkedAt ? Math.max(0, (Date.now() - Date.parse(index.checkedAt)) / 1000) : null;
      return [
        '# TYPE livinggraph_http_responses_total counter',
        ...[...completed].map(([status, count]) => `livinggraph_http_responses_total{class="${status}"} ${count}`),
        '# TYPE livinggraph_http_duration_seconds histogram',
        ...bounds.map((bound, index) => `livinggraph_http_duration_seconds_bucket{le="${bound}"} ${buckets[index]}`),
        `livinggraph_http_duration_seconds_bucket{le="+Inf"} ${total}`,
        `livinggraph_http_duration_seconds_count ${total}`,
        `livinggraph_http_duration_seconds_sum ${seconds}`,
        '# TYPE livinggraph_reads_inflight gauge', `livinggraph_reads_inflight ${inFlight}`,
        '# TYPE livinggraph_reads_overload_total counter', `livinggraph_reads_overload_total ${overloads}`,
        '# TYPE livinggraph_index_sync_failures_total counter', `livinggraph_index_sync_failures_total ${syncErrors}`,
        '# TYPE livinggraph_index_checkpoint gauge', `livinggraph_index_checkpoint ${index?.indexedThrough ?? 'NaN'}`,
        '# TYPE livinggraph_index_lag_blocks gauge', `livinggraph_index_lag_blocks ${index?.lag ?? 'NaN'}`,
        '# TYPE livinggraph_index_check_age_seconds gauge', `livinggraph_index_check_age_seconds ${checkpointAge ?? 'NaN'}`,
        '',
      ].join('\n');
    },
  };
}
