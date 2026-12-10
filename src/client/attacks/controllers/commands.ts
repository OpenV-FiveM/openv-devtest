import { KERNEL_COMMANDS, NET_EVENTS, rpcReplySchema, type RpcReply } from '@openv/contracts';

// F8 `devtest <check>`: behaves like a cheating client and reports what openv-core did (docs/reference/commands.md).
// Raw net events are allowed here only because this is a [dev] resource.

const TIMEOUT_MS = 5_000;
let nextId = 2_000_000_000;
const waiting = new Map<number, (reply: RpcReply | null) => void>();

onNet(NET_EVENTS.rpcReply, (message: unknown) => {
  const parsed = rpcReplySchema.safeParse(message);
  if (!parsed.success) return;
  const done = waiting.get(parsed.data.id);
  if (!done) return;
  waiting.delete(parsed.data.id);
  done(parsed.data);
});

/** Sends a raw request envelope (`payload` untouched) and waits for the matching reply, or null on timeout. */
function raw(name: string, payload: unknown, envelope?: unknown): Promise<RpcReply | null> {
  const id = nextId++;
  return new Promise((resolve) => {
    waiting.set(id, resolve);
    setTimeout(() => {
      if (waiting.delete(id)) resolve(null);
    }, TIMEOUT_MS);
    emitNet(NET_EVENTS.rpc, envelope ?? { id, name, payload });
  });
}

const outcome = (reply: RpcReply | null) => (reply === null ? 'no reply' : reply.ok ? 'ok' : reply.error);
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(() => resolve(), ms));
const say = (line: string) => console.log(`[devtest] ${line}`);

const CHECKS: Record<string, (args: string[]) => Promise<void>> = {
  async ping() {
    const started = GetGameTimer();
    const reply = await raw('kernel:ping', null);
    say(`ping: ${outcome(reply)} in ${GetGameTimer() - started} ms (expected ok)`);
  },
  async badpayload() {
    const wrongInput = await raw('kernel:ping', { give: 'me money', amount: 1e9 });
    say(`wrong input: ${outcome(wrongInput)} (expected invalid_input)`);
    const unknown = await raw('kernel:doesNotExist', null);
    say(`unknown name: ${outcome(unknown)} (expected no_handler)`);
    const big = await raw('kernel:ping', 'x'.repeat(40_000));
    say(`oversized payload: ${outcome(big)} (expected payload_too_large)`);
    const garbage = await raw('', null, 'not an envelope');
    say(`garbage envelope: ${outcome(garbage)} (expected no reply; the server drops and records it)`);
    say('see it on the server: events security_telemetry');
  },
  async flood(args) {
    const count = Math.min(Math.max(Number(args[0]) || 40, 1), 200);
    const replies = await Promise.all(Array.from({ length: count }, () => raw('kernel:ping', null)));
    const tally = new Map<string, number>();
    for (const r of replies) tally.set(outcome(r), (tally.get(outcome(r)) ?? 0) + 1);
    say(
      `flood x${count}: ${[...tally].map(([k, n]) => `${k} ${n}`).join(', ')} (expected some rate_limited)`,
    );
  },
  async forbidden() {
    const reply = await raw('kernel:permissionProbe', null);
    say(`permission probe: ${outcome(reply)} (forbidden unless you hold system.kernel.diagnostics.probe)`);
  },
  async forge(args) {
    const key = args[0] ?? 'devtest:flag';
    const before = LocalPlayer.state[key] as unknown;
    LocalPlayer.state.set(key, 9999, true);
    await wait(1_000);
    const after = LocalPlayer.state[key] as unknown;
    say(`forge ${key}: before ${JSON.stringify(before)}, wrote 9999, now ${JSON.stringify(after)}`);
    say(
      after === 9999
        ? 'not reverted: is the key server-owned? run "state <your id> devtest:flag 1" in the server console first'
        : 'PASS: the server reverted the write (see: events state:reverted)',
    );
  },
};

RegisterCommand(
  KERNEL_COMMANDS.devtest,
  (_source: number, args: string[]) => {
    const [check, ...rest] = args;
    const run = check ? CHECKS[check] : undefined;
    if (!run) return say(`usage: devtest <${Object.keys(CHECKS).join('|')}>`);
    run(rest).catch((error: unknown) => say(`${check} crashed: ${String(error)}`));
  },
  false,
);
