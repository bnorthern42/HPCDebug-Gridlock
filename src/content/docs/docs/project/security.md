---
title: "Security Policy"
description: "Supported GridLock 0.18.x versions, C99 Plugin ABI v2.1 & Lua sandbox security model, private vulnerability reporting, and safe-harbor guidance."
editUrl: "https://github.com/bnorthern42/HPCDebug-Gridlock/blob/master/SECURITY.md"
sidebar:
  label: "Security"
  order: 2
---

<div data-pagefind-body>

<span hidden data-pagefind-filter="kind:project"></span>
<span hidden data-pagefind-meta="title:Security Policy"></span>

## Supported Versions

Security updates target the latest `0.18.x` release line on `master`. Pre-`1.0.0` releases do not backport patches to earlier `0.17.x` or older snapshots.

| Release / Surface | Supported | Notes |
| :--- | :---: | :--- |
| GridLock `v0.18.x` (`>= 0.18.0`) | Supported | Current `0.x` release line (`v0.18.0` latest stable, best-effort pre-`1.0.0` security fixes) |
| GridLock `< 0.18.0` | Unsupported | Upgrade to `v0.18.0` or newer |
| HPCDebug.com (`master`) | Supported | Continuously deployed static site on GitHub Pages |

## Plugin & Lua Sandbox Security Model (`v0.18.0`)

GridLock's **C99 Plugin ABI v2.1** (`0x00020001u`, binary-compatible with `v2.0`) and optional Tier-2 **Lua / LuaJIT** host (`plugins/gridlock_lua/libgridlock_lua.so`) enforce defense-in-depth boundaries so opening an untrusted project directory never executes arbitrary native or scripted code:

- **Workspace Trust Prompts (`trusted_workspaces` & `SHA-256` Allowlist):** Workspace native binaries under `<workspace>/.gridlock/plugins/` are `SHA-256` hashed before `dlopen()` and remain blocked until explicitly approved in user-owned `~/.config/gridlock/config.toml`; world-writable plugin directories/binaries and escaping symlinks are rejected.
- **Lua Instruction-Count Watchdog (`lua_sethook`):** Every `lua_pcall` entry point executes under a `1,000,000`-instruction `lua_sethook` timeout guard in `LuaVmRuntime`.
- **Untrusted Workspace Lua Restrictions:** Untrusted `<workspace>/.gridlock/init.lua` runs in a restricted environment stripping `os.execute`, `os.remove`, `os.rename`, `io.popen`, and `package.loadlib`.
- **Isolated Configuration (`--config-dir` & `GRIDLOCK_CONFIG_DIR`):** Evaluate untrusted plugins or scripts in a disposable profile (`gridlock --config-dir /tmp/gl-sandbox`) without touching `~/.config/gridlock/`.

## Reporting a Vulnerability

:::caution[Do not open public issues for security vulnerabilities]
Please report suspected security defects privately so maintainers can triage and patch them before public disclosure.
:::

- **GridLock IDE, Debugger (`ptrace` / GDB / LLDB / PMPI), or Plugin ABI:** Submit a private report via [GitHub Private Vulnerability Reporting on `bnorthern42/GridLock`](https://github.com/bnorthern42/GridLock/security/advisories/new).
- **HPCDebug.com Website, CI/CD Workflows, or Static Build:** Submit a private report via [GitHub Private Vulnerability Reporting on `bnorthern42/HPCDebug-Gridlock`](https://github.com/bnorthern42/HPCDebug-Gridlock/security/advisories/new).

When reporting an issue, include:

1. A minimal reproducible Proof of Concept (PoC) or affected URL/component.
2. Environment details (Linux distribution, Wayland compositor / X11 version, MPI implementation and version, debugger backend and version, or browser/OS).
3. Impact assessment and any suggested remediation.

## Response & Safe Harbor

- **Triage SLA:** Maintainers aim to acknowledge private reports within **72 hours** and provide an initial severity and remediation assessment within **7 days**.
- **Safe Harbor:** Good-faith security research conducted on local sandboxes, disposable `--config-dir` profiles, or non-production environments without accessing third-party data or degrading public infrastructure is welcomed under coordinated disclosure.

For GridLock's full C99 Plugin ABI v2.1, Lua watchdog, `SafeFileLoader`, GDB/MI hardening, and `ptrace` threat model, see the [GridLock Upstream Security Policy](/docs/developer/project/security/).

</div>
