import {parseArgs} from 'node:util';
import {hostedConfig, preflightHosting} from '../sdk/hosting.mjs';

try {
  const {values} = parseArgs({options: {staged: {type: 'string'}}});
  console.log(JSON.stringify(await preflightHosting(await hostedConfig(), {staged: values.staged}), null, 2));
} catch (error) {
  console.error('Hosting preflight:', error.message);
  process.exitCode = 1;
}
