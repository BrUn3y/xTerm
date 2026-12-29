# Active Agents and Discord Presence

## Delivered: workspace counter

The desktop status bar shows `1 agent running` or `N agents running` only when
the total is greater than zero. It sums detected agent sessions across **all**
tabs and split panes, regardless of focus, project, provider, or Remote Mode
sharing. Plain shells, SSH transports without an agent, connecting, failed,
exited, and closed sessions do not contribute. An explicitly reported harness
inside SSH does count. Ending an agent in an otherwise live shell removes it
when the existing monitor clears its agent identity.

“Running” means the monitor has a detected or explicitly reported live harness: `running`,
`working`, `ready`, and `attention` all count. It does not mean the model is
currently generating tokens. The current monitor exposes one harness per pane;
this is not a count of hidden subprocesses or subagents inside a provider.
Detection retains the existing platform support, polling interval, and custom
report lifecycle (`stopped` or return to the shell prompt). The UI does not
invent agent identities or scan additional operating-system processes.

## Delivered: Discord Rich Presence

Discord Rich Presence is off by default. It shares only the xTerm name, logo,
elapsed time, and optionally a single `1 Agent` / `N Agents` line. From v0.12.0,
this counts all detected open agent sessions, including agents waiting for
input or approval. The main process counts all live sessions on metadata
changes and session removal, regardless of the active tab or pane. At zero the
count disappears but the xTerm card stays visible.

The publisher connects to the local Discord desktop client's RPC socket using
the public application ID. It does not send terminal content, agent names,
models, or paths, and does not use credentials. Unchanged counts are not
republished. Rapid changes are combined, and after reconnecting only the
current count is sent. Disabling the integration or closing the xTerm window
clears the activity. See the [setup instructions](../README.md#discord-rich-presence).

## Validation for the delivered counter

- `node --test tests/active-agents.test.cjs`: aggregation and server-rendered UI.
- `npm run test:active-agents-ui`: real App with a simulated desktop bridge;
  requires the Vite server on port 5177 (or `XTERM_UI_TEST_URL`). Covers live
  updates, hidden tabs, splits, stop/exit/close/restart, and plain/reported SSH
  sessions. Checks Original/Monolith in light/dark at three window sizes,
  including non-overlapping footer geometry and at least 4.5:1 text contrast.
- `npm test` and `npm run build`: existing regression suite and both renderers.
- `node --test tests/discord-presence.test.cjs`: simulated Discord client,
  exact payload, singular/plural counts, coalescing, and opt-out.
- `npm run test:pty`: verifies the open-agent count across two live PTY sessions.

## Official references

- [Rich Presence overview](https://docs.discord.com/developers/rich-presence/overview)
- [RPC transport and commands](https://docs.discord.com/developers/topics/rpc)
- [Social SDK Rich Presence](https://docs.discord.com/developers/discord-social-sdk/development-guides/setting-rich-presence)
