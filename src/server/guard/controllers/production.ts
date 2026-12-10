import { TELEMETRY_CONVARS } from '@openv/contracts';

// openv-devtest sends malformed and forged messages on purpose; it must never run on a live server.
const SELF = GetCurrentResourceName();

if (GetConvar(TELEMETRY_CONVARS.environment.name, TELEMETRY_CONVARS.environment.default) === 'production') {
  console.error(`[${SELF}] refusing to run with openv_environment=production; stopping`);
  setTimeout(() => ExecuteCommand(`stop ${SELF}`), 0);
}
