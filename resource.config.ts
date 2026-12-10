import { defineResource } from '@openv/tooling';

export default defineResource({
  description:
    'Development only: plays a cheating client to prove openv-core rejects it (never run in production)',
  version: '0.1.0',
  dependencies: ['openv-core'],
});
