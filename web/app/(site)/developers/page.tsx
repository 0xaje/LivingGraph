import type {Metadata} from 'next';
import Link from 'next/link';
import {DocsLayout, DocSection, DocTable} from '@/components/docs/DocsLayout';
import {CodeBlock, CodeGroup} from '@/components/ui/CodeBlock';
import {getConfig} from '@/lib/gno/server';
import {caseFor} from '@/lib/cases';
import {publicURL} from '@/lib/site';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title: 'Developers', description: 'Read a run, replay it, page the render API, verify a proof offline and embed the reproducible badge.'};

const toc = [
  {id: 'quickstart', label: 'Quickstart'}, {id: 'replay', label: 'Replay a run'}, {id: 'render-api', label: 'Render API v1'},
  {id: 'read-api', label: 'Read service API'}, {id: 'composed', label: 'Composed methods'}, {id: 'proofs', label: 'Proofs'},
  {id: 'sdk', label: 'SDK'}, {id: 'badge', label: 'Badge'}, {id: 'errors', label: 'Errors and limits'},
];

export default async function DevelopersPage() {
  const config = await getConfig();
  const chain = config.ok ? config.data.chain : 'dev';
  const realms = config.ok ? config.data.realms : {dataset: 'gno.land/r/livinggraph/dataset', model: 'gno.land/r/livinggraph/model'};
  const compute = config.ok ? config.data.compute?.realm ?? 'gno.land/r/livinggraph/compute' : 'gno.land/r/livinggraph/compute';
  const site = publicURL();
  const run = caseFor(chain)?.hero ?? 1;
  return (
    <DocsLayout current="/developers" eyebrow="Developers" title="Read, replay, verify." italic="No wallet, no key."
      lead={<>Every endpoint here is read-only and public. Examples use <code className="font-mono text-ink text-[.9em]">{site}</code> on <code className="font-mono text-ink text-[.9em]">{chain}</code>.</>} toc={toc}>
      <DocSection id="quickstart" title="Quickstart">
        <p>Read run {run}: its method, the revision it pinned, the output in milli-units and the runner.</p>
        <CodeGroup items={[
          {label: 'curl', lang: 'bash', code: `curl -s "${site}/api/object?kind=run&id=${run}"`},
          {label: 'JavaScript', lang: 'js', code: `const res = await fetch('${site}/api/object?kind=run&id=${run}');\nconst {item, related, height} = await res.json();\n// item.milli is an integer: 20000 means 20.000\nconsole.log(item.model, 'v' + item.version, item.milli / 1000, 'at block', height);`},
        ]} />
        <p>Values are integers in thousandths. Format them yourself; never parse a formatted number back.</p>
      </DocSection>
      <DocSection id="replay" title="Replay a run">
        <p>The model realm recomputes the run from its pinned revision. <code>matches</code> is true only if it reproduces the recorded output exactly.</p>
        <CodeBlock lang="bash" code={`curl -s "${site}/api/replay?id=${run}"\n# {"id":${run},"version":1,"milli":20000,"matches":true}`} />
      </DocSection>
      <DocSection id="render-api" title="Render API v1">
        <p>The realms answer plain-text <code>Render</code> paths, readable through Gnoweb or any Gno RPC <code>vm/qrender</code> query. The first line names the schema.</p>
        <DocTable caption="Realm render routes" head={['Realm', 'Path', 'Returns']} rows={[
          [<code key="r">dataset</code>, <code key="p">api-v1/{'{id}'}/{'{version}'}</code>, 'One revision: id, version, values'],
          [<code key="r">dataset</code>, <code key="p">api-v1/dataset/{'{id}'}/detail</code>, 'Owner and latest version'],
          [<code key="r">dataset</code>, <code key="p">api-v1/dataset/{'{id}'}/metadata/{'{version}'}</code>, 'Unit, source and license'],
          [<code key="r">dataset</code>, <code key="p">api-v2/list/{'{offset}'}/{'{ceiling}'}</code>, 'A stable page of 20 datasets'],
          [<code key="r">model</code>, <code key="p">api-v1/model/{'{id}'}/detail</code>, 'Algorithm, dataset, parent and author'],
          [<code key="r">model</code>, <code key="p">api-v1/run/{'{id}'}/detail</code>, 'Method, version, milli-output, runner'],
          [<code key="r">model</code>, <code key="p">api-v1/run/{'{id}'}/replay</code>, 'Recomputes the run in Gno'],
          [<code key="r">model</code>, <code key="p">api-v2/runs/{'{offset}'}/{'{ceiling}'}</code>, 'A stable page of 20 runs, newest first'],
          [<code key="r">compute</code>, <code key="p">api-v1/method/{'{id}'}</code>, 'Program, pinned input, unit, dependencies'],
          [<code key="r">compute</code>, <code key="p">api-v1/replay/{'{id}'}</code>, 'Recomputes a composed run'],
        ]} />
        <p className="text-[14px]">Realms on this deployment: <code>{realms.dataset}</code>, <code>{realms.model}</code> and <code>{compute}</code>. Pass the <code>ceiling</code> from the first page to later pages so new objects never shift a page under you.</p>
      </DocSection>
      <DocSection id="read-api" title="Read service API">
        <p>The full contract is published as <a href="/openapi.json" className="link text-accent">OpenAPI 3</a>. Every path below is reachable on this site under the same name.</p>
        <DocTable caption="Read service endpoints" head={['Endpoint', 'Returns']} rows={[
          [<code key="e">/api/graph</code>, 'The latest page of datasets, methods and runs, with the block height'],
          [<code key="e">/api/object?kind=run&amp;id=1</code>, 'One dataset, model or run with its related objects'],
          [<code key="e">/api/revision?id=…&amp;version=…&amp;height=…</code>, 'Revision values as of a block'],
          [<code key="e">/api/collection?kind=run&amp;offset=0</code>, 'Stable pages of 20 with a ceiling'],
          [<code key="e">/api/dataset-manifest?id=…&amp;version=…</code>, 'Canonical input, documentation and SHA-256 digests'],
          [<code key="e">/api/compute?kind=method&amp;id=…</code>, 'Composed methods, runs and replays'],
          [<code key="e">/api/discovery?kind=run&amp;owner=g1…</code>, 'Indexed contributions with block and hash, paged by nextBefore'],
          [<code key="e">/api/run-proof?id=1&amp;download=1</code>, 'A portable proof; add kind=compute-run for composed runs'],
          [<code key="e">/api/transaction?hash=…</code>, 'A receipt by exact hash, hex or base64'],
          [<code key="e">/readyz</code>, 'Realm health and evidence index state'],
        ]} />
      </DocSection>
      <DocSection id="composed" title="Composed methods">
        <p>A <code>bounded-stack/1</code> program is a comma-separated list: <code>count</code>, <code>sum</code>, <code>mean</code> and <code>peak</code> read the pinned revision; <code>n:&lt;int&gt;</code> pushes a constant; <code>@method</code> calls a published method; <code>+ - * / min max</code> combine the top two values. At most 24 instructions, 96 steps of work and depth 4. Units are checked.</p>
        <CodeBlock lang="bash" code={`# change in the mean between two pinned revisions\nmean,@initial-mean,-\n\ncurl -s "${site}/api/compute?kind=replay&id=1"`} />
      </DocSection>
      <DocSection id="proofs" title="Verify a proof offline">
        <p>A proof carries the raw transaction, the pinned inputs with digests and the realm source digests. Verification needs no network.</p>
        <CodeBlock lang="bash" code={`curl -sL "${site}/api/run-proof?id=${run}&download=1" -o proof.json\nnode scripts/verify-run-proof.mjs proof.json`} />
        <p>Or drop the file into the <Link href="/evidence#verify" className="link text-accent">in-browser verifier</Link>, which runs the same checks with Web Crypto.</p>
      </DocSection>
      <DocSection id="sdk" title="SDK">
        <p>The repository’s <code>sdk/</code> is plain ES modules for Node.js 22.13 or newer.</p>
        <CodeBlock lang="js" filename="read.mjs" code={`import {GnoClient} from './sdk/client.mjs';\n\nconst client = new GnoClient({\n  rpc: 'http://127.0.0.1:26657', chain: '${chain}',\n  datasetRealm: '${realms.dataset}', modelRealm: '${realms.model}',\n});\nconst {item} = await client.object('run', ${run});\nconst replay = await client.replay(${run});\nconsole.log(item.milli, replay.matches);`} />
        <DocTable caption="SDK modules" head={['Module', 'Exports']} rows={[
          [<code key="m">client.mjs</code>, <><code>GnoClient</code>: graph, collection, object, replay, revision, transaction</>],
          [<code key="m">compute.mjs</code>, <><code>computeRead</code>, <code>calculateProgram</code>, <code>computeInputs</code></>],
          [<code key="m">evidence.mjs</code>, <><code>verifyProof</code>, <code>proofInput</code></>],
          [<code key="m">receipt.mjs</code>, <><code>receiptFromRPC</code>: exact-hash receipts with plain failure reasons</>],
          [<code key="m">transaction-id.mjs</code>, <><code>transactionID</code>: hex and base64 hashes</>],
        ]} />
      </DocSection>
      <DocSection id="badge" title="Reproducible badge">
        <p>Each record has a badge that replays the run when it is fetched. It reads “Not verified” if the replay fails.</p>
        <CodeGroup items={[
          {label: 'Markdown', lang: 'md', code: `[![Reproducible](${site}/embed/r/${chain}/${run}/badge.svg)](${site}/r/${chain}/${run})`},
          {label: 'HTML', lang: 'html', code: `<iframe src="${site}/embed/r/${chain}/${run}" width="360" height="72" title="LivingGraph record ${run}" loading="lazy"></iframe>`},
        ]} />
      </DocSection>
      <DocSection id="errors" title="Errors and limits">
        <DocTable caption="HTTP status codes" head={['Status', 'Meaning', 'What to do']} rows={[
          ['400', 'A parameter is malformed', 'Fix the ID, version or hash'],
          ['404', 'The object does not exist on this chain', 'Check the chain segment and ID'],
          ['503', 'The service is busy, the node is unreachable or the index is catching up', <>Retry after the <code key="r">Retry-After</code> seconds</>],
        ]} />
        <p>Each process admits 32 concurrent reads; excess requests get <code>503</code> with <code>Retry-After: 2</code>. RPC reads time out after six seconds. Cache responses by block height, not by time.</p>
      </DocSection>
    </DocsLayout>
  );
}
