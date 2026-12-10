import { CHARACTER_RPCS, KERNEL_COMMANDS } from '@openv/contracts';
import { Rpc } from '@openv/sdk-client';

// F8 `char …`: drives the character RPCs until the character screen exists (Phase 4).

const USAGE = ['char list', 'char create <first> <last> <YYYY-MM-DD> <male|female>', 'char delete <id>'];

RegisterCommand(
  KERNEL_COMMANDS.char,
  async (_source: number, args: string[]) => {
    const [verb, ...rest] = args;
    if (verb === 'list') {
      const result = await Rpc.call(CHARACTER_RPCS.list, null);
      if (!result.ok) return console.log(`char: ${result.error}`);
      if (!result.data.ok) return console.log(`char: ${result.data.reason}`);
      const { characters, max } = result.data.value;
      console.log(`char: ${characters.length} of ${max}`);
      for (const c of characters)
        console.log(`  #${c.id} state id ${c.stateId}  ${c.firstName} ${c.lastName}  ${c.dob}  ${c.gender}`);
      return;
    }
    if (verb === 'create' && rest.length === 4) {
      const [firstName, lastName, dob, gender] = rest as [string, string, string, string];
      const result = await Rpc.call(CHARACTER_RPCS.create, {
        firstName,
        lastName,
        dob,
        gender: gender as 'male' | 'female',
      });
      if (!result.ok) return console.log(`char: ${result.error}`);
      if (!result.data.ok) return console.log(`char: ${result.data.reason}`);
      const c = result.data.value;
      return console.log(`char: created #${c.id}, state id ${c.stateId}: ${c.firstName} ${c.lastName}`);
    }
    if (verb === 'delete' && rest[0]) {
      const result = await Rpc.call(CHARACTER_RPCS.delete, { id: Number(rest[0]) });
      if (!result.ok) return console.log(`char: ${result.error}`);
      return console.log(result.data.ok ? `char: deleted #${rest[0]}` : `char: ${result.data.reason}`);
    }
    for (const line of USAGE) console.log(line);
  },
  false,
);
