# openv-devtest

Development only. Plays a cheating client on purpose (malformed RPCs, floods, forbidden calls, forged state bags) so
you can see [OpenV](https://github.com/OpenV-FiveM/openv)'s kernel refuse each one. It stops itself when
`openv_environment` is `production`, and `doctor` fails if it runs there. **Never ensure it on a live server.**

F8 commands: `devtest ping | badpayload | flood | forbidden | forge`. Details:
[commands reference](https://github.com/OpenV-FiveM/openv/blob/main/docs/reference/commands.md#devtest-f8-openv-devtest).

MIT licensed.
