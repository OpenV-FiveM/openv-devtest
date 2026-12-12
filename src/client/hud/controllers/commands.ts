import { KERNEL_COMMANDS } from '@openv/contracts';
import { Hud, Ui } from '@openv/sdk-client';

// F8 `hudtest …`: drives the status HUD until needs, medical and the other systems feed it.

const USAGE = [
  'hudtest status <name> <value> [flash]   hunger, thirst or stress, 0-100',
  'hudtest buff <timed|value|permanent> [seconds|value] [label]',
  'hudtest modifier <percent> <seconds>     then run a client progress: hudtest progress',
  'hudtest progress                         a 5 s client progress (speed modifier applies)',
  'hudtest busy <on|off>                    then hudtest disabled',
  'hudtest disabled',
  'hudtest clear',
];

const STATUSES = {
  hunger: { icon: 'food', color: '#F2A72E', order: 1 },
  thirst: { icon: 'drink', color: '#6AA9FF', order: 2 },
  stress: { icon: 'brain', color: '#A57BFF', order: 3, inverted: true, hideZero: true },
} as const;

const BUFFS = {
  timed: { id: 'devtest_timed', icon: 'timer', color: '#52984A', type: 'timed' },
  value: { id: 'devtest_value', icon: 'zap', color: '#F5DD42', type: 'value' },
  permanent: { id: 'devtest_permanent', icon: 'skull', color: '#FF6461', type: 'permanent' },
} as const;

RegisterCommand(
  KERNEL_COMMANDS.hudtest,
  async (_source: number, args: string[]) => {
    const [verb, a, b, c] = args;
    if (verb === 'status' && a && a in STATUSES && b !== undefined) {
      const ok = Hud.setStatus({
        name: a,
        value: Number(b),
        max: 100,
        flash: c === 'flash',
        ...STATUSES[a as keyof typeof STATUSES],
      });
      return console.log(`hudtest: ${ok ? `${a} ${b}` : 'refused'}`);
    }
    if (verb === 'buff' && a && a in BUFFS) {
      const def = BUFFS[a as keyof typeof BUFFS];
      Hud.defineBuff(def);
      const value = b === undefined ? undefined : Number(b);
      const ok = Hud.applyBuff({
        id: def.id,
        unique: true,
        ...(value !== undefined ? { value } : {}),
        ...(c ? { label: c } : {}),
      });
      return console.log(`hudtest: ${ok ? `${a} buff shown` : 'refused'}`);
    }
    if (verb === 'modifier' && a && b) {
      const ok = Ui.progressModifier(Number(a), Number(b) * 1000);
      return console.log(
        `hudtest: ${ok ? `progress at ${a} % for ${b} s` : 'refused (one already running?)'}`,
      );
    }
    if (verb === 'progress') {
      const result = await Ui.progress({ label: 'HUD test', duration: 5000 });
      return console.log(`hudtest: progress ${result}`);
    }
    if (verb === 'busy' && (a === 'on' || a === 'off')) {
      Hud.busy('devtest', a === 'on');
      return console.log(`hudtest: busy ${a}`);
    }
    if (verb === 'disabled')
      return console.log(
        `hudtest: disabled ${Hud.isDisabled()}, allowing dead ${Hud.isDisabled({ allowDead: true })}`,
      );
    if (verb === 'clear') {
      for (const name of Object.keys(STATUSES)) Hud.removeStatus(name);
      for (const def of Object.values(BUFFS)) Hud.removeBuff(def.id);
      Hud.busy('devtest', false);
      return console.log('hudtest: cleared');
    }
    for (const line of USAGE) console.log(line);
  },
  false,
);
