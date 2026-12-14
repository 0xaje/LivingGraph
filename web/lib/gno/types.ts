// Response shapes of the LivingGraph read service (app/server.mjs). Keep in step with docs/BACKEND.md.
export type Algorithm = 'mean' | 'peak';

export interface Dataset { id: string; owner: string; latest: number }
export interface Model { id: string; owner: string; dataset: string; algorithm: Algorithm; parent: string | null }
export interface Run { id: number; model: string; version: number; milli: number; runner: string }

export interface Graph {
  chain: string; height: number; offset: number;
  realms: {dataset: string; model: string};
  datasets: Dataset[]; models: Model[]; runs: Run[];
}

export type Related = {kind: 'model'; item: Model} | {kind: 'dataset'; item: Dataset};
export interface ObjectRead<T> { item: T; related: Related[]; chain: string; height: number; realm: string }

export interface Replay { id: number; version: number; milli: number; matches: boolean }
export type Schema = 'integer-series/1' | 'decimal-series/2';
export type Protocol = 'bounded-stack/1' | 'bounded-stack/2';
/** Whole numbers for integer-series/1; up to three decimal places for decimal-series/2 (ADR 0005). */
export interface Revision { id: string; version: number; schema?: Schema; values: number[] }
/** A result on its pinned revision and the same method on the latest revision, without recording. */
export interface Drift { id: number; version: number; milli: number; latest: number; current: number; chain?: string }
export interface ComputeDrift { method: string; version: number; milli: number; latest: number; current: number; chain: string; observedHeight: number }
export interface ComputeOperator { name: string; realm: string; ratio: boolean }
export interface ComputeOperators { items: ComputeOperator[]; total: number; chain: string; realm: string; observedHeight: number }

export interface Documentation { id: string; version: number; unit: string | null; source: string | null; license: string | null }
export interface ProofInput extends Revision {
  realm: string; schema: Schema; canonical: string; sha256: string;
  documentation: Documentation; documentationHash: string;
}
export interface DatasetManifest { schema: 'livinggraph/dataset-manifest/1'; chain: string; owner: string; input: ProofInput }

export interface ComputeMethod {
  id: string; owner: string; dataset: string; version: number; parent: string | null;
  schema: Schema; protocol: Protocol; steps: number; depth: number;
  unit: string; program: string; dependencies: string[]; operators?: string[];
}
/** realm is the package path of an application realm that recorded the run, or null for an account. */
export interface ComputeRun { id: number; method: string; milli: number; runner: string; realm?: string | null }
export interface ComputeReplay { id: number; milli: number; matches: boolean }
export interface ComputeRead<T> { item: T; chain: string; realm: string; observedHeight: number }

export type IndexState = 'disabled' | 'starting' | 'waiting-for-start' | 'catching-up' | 'current' | 'degraded';
export interface IndexStatus {
  state: IndexState; chain?: string; startHeight?: number; indexedThrough?: number;
  indexedBlockTime?: string | null; observedHead?: number | null; lag?: number | null; checkedAt?: string | null;
}

export type DiscoveryKind = 'dataset' | 'model' | 'run' | 'compute-method' | 'compute-run' | 'compute-operator';
export interface DiscoveryItem {
  sequence: number; kind: DiscoveryKind; id: string; version: number; owner: string;
  dataset: string | null; model: string | null; hash: string; eventIndex: number; height: number;
}
export interface Discovery { index: IndexStatus; items: DiscoveryItem[]; nextBefore: number | null }

export interface ReceiptEvent {
  type: 'DatasetPublished' | 'ModelPublished' | 'ExecutionRecorded' | 'ComputeMethodPublished' | 'ComputeExecutionRecorded' | 'ComputeOperatorRegistered';
  realm: string; index: number; [field: string]: string | number;
}
export interface Receipt {
  chain: string; hash: string; status: 'confirmed' | 'failed' | 'not-found';
  height?: number; index?: number; failure?: string | null; failureCode?: string | null; events?: ReceiptEvent[];
  source?: 'saved-index'; index_?: IndexStatus;
}

export interface Config {
  chain: string; datasetURL: string; modelURL: string;
  realms: {dataset: string; model: string};
  compute?: {realm: string; url: string};
}

export interface Collection<T> {
  chain: string; realm: string; observedHeight: number; kind: string;
  offset: number; ceiling: number; items: T[]; nextOffset: number | null;
}

export interface Ready { status: 'ready' | 'index-not-current' | 'realms-unavailable'; chain: string; height?: number; index: IndexStatus }

export interface RunProof {
  schema: 'livinggraph/run-proof/1' | 'livinggraph/compute-proof/1';
  chain: string;
  run: Run | ComputeRun;
  source: {realm: string; file: string; sha256: string; operator?: string}[];
  /** independentlyCalculatedMilli is null when a realm operator was used: only the chain replay recomputes it. */
  replay: {realm: Replay | ComputeReplay; independentlyCalculatedMilli: number | null};
  transaction: {hash: string; rawBase64: string; height: number; blockHash: string; blockTime: string; index: number; event: ReceiptEvent};
  verification: string;
  input?: ProofInput; inputs?: ProofInput[]; model?: Model; methods?: ComputeMethod[];
}

export type ApiResult<T> =
  | {ok: true; data: T; status: number; readAt: number}
  | {ok: false; status: number; error: string; readAt: number; detail?: unknown};
