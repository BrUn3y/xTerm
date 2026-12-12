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

## Planned: Discord Rich Presence (not implemented)

Goal: show **xTerm** in the user's Discord activity, with the same running-agent
total as the desktop. This is profile activity, not a bot posting to a channel.

### 1. Validate the integration and register xTerm

- Register a Discord application named xTerm and upload the approved xTerm icon.
- Prototype local desktop IPC / `SET_ACTIVITY` against Discord's documented RPC
  interface. Compare it with the Social SDK recommendation before choosing a
  maintained client or small main-process adapter. Validate availability,
  authentication/approval requirements, licensing, and packaging for a non-game
  Electron app on macOS, Linux, and Windows. Do not assume all RPC commands have
  the same authorization requirements or ship an unverified integration.
- Use the public application ID in configuration, never a bot token, user token,
  or embedded client secret. If the chosen route needs an authorization flow,
  design and review that separately before implementation.

### 2. Establish one authoritative count

- Move the running-session predicate into a pure module consumable by the
  Electron main process and renderer, retaining the same exclusions and tests.
- Produce an initial snapshot and change events from the session manager on
  agent detection/removal, terminal creation/exit/closure, and workspace teardown.
  Publish the aggregate to the UI through a narrow preload API.
- Discord consumes this main-process aggregate, not the focused pane, terminal
  output, remote device count, or a renderer-provided number. Keep one publisher
  per app instance; coordinate ownership if multi-window support is added.

### 3. Opt-in presence and privacy

- Add a persisted **Discord Rich Presence** preference, disabled by default.
- With sharing enabled and `N > 0`, publish xTerm activity with
  `1 agent running` / `N agents running` and the xTerm icon. Start a continuous
  activity timer on the zero-to-positive transition, not on every count change.
- At zero, clear xTerm's activity entirely: never publish `0 agents running`.
  Clear it on opt-out, workspace teardown, and normal app shutdown too.
- Send only the aggregate, application identity, and optional timer: no project
  names, paths, commands, prompts, model names, hostnames, SSH details, invitation
  links, or Remote Mode credentials. No join/spectate buttons or remote access.
- Explain that Discord must be running locally and the user's Discord activity
  visibility settings still apply. Missing Discord is a quiet disconnected state,
  not a terminal error; keep the UI counter usable offline.

### 4. Resilience and validation

- Deduplicate unchanged totals and coalesce rapid updates according to the
  verified API limits. Prioritize a clear at zero/opt-out; cancel pending positive
  updates so a stale count cannot reappear after the clear.
- Reconnect with capped backoff. After Discord restarts, publish only the latest
  opted-in, positive snapshot; never replay buffered activity. Dispose timers,
  subscriptions, and sockets on shutdown. Do not promise cleanup after a crash:
  verify Discord's disconnect behavior in the prototype.
- Unit-test aggregation and an injectable fake presence transport: `0 → 1 → 3 →
  1 → 0`, inactive tabs, splits, session exit/restart/closure, opting out during a
  pending update, reconnect, shutdown, and transport failure. Assert privacy by
  checking the exact payload fields.
- Manually verify the real Discord desktop client on each supported OS, including
  Discord absent/restarted, activity sharing disabled, both xTerm themes, and
  packaged apps. Do not publish real presence from automated tests.

## Validation for the delivered counter

- `node --test tests/active-agents.test.cjs`: aggregation and server-rendered UI.
- `npm run test:active-agents-ui`: real App with a simulated desktop bridge;
  requires the Vite server on port 5177 (or `XTERM_UI_TEST_URL`). Covers live
  updates, hidden tabs, splits, stop/exit/close/restart, and plain/reported SSH
  sessions. Checks Original/Monolith in light/dark at three window sizes,
  including non-overlapping footer geometry and at least 4.5:1 text contrast.
- `npm test` and `npm run build`: existing regression suite and both renderers.

## Official references for the implementation spike

- [Rich Presence overview](https://docs.discord.com/developers/rich-presence/overview)
- [RPC transport and commands](https://docs.discord.com/developers/topics/rpc)
- [Social SDK Rich Presence](https://docs.discord.com/developers/discord-social-sdk/development-guides/setting-rich-presence)

These references guide the future prototype; this change adds no Discord
dependency, credentials, network connection, or live presence publishing.
