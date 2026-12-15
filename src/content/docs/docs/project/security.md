---
title: "Security Policy"
description: "Supported GridLock versions, private vulnerability reporting, response expectations, and safe-harbor guidance for debugger and website security research."
editUrl: "https://github.com/bnorthern42/HPCDebug-Gridlock/blob/master/SECURITY.md"
sidebar:
  label: "Security"
  order: 2
---

<div data-pagefind-body>

<span hidden data-pagefind-filter="kind:project"></span>
<span hidden data-pagefind-meta="title:Security Policy"></span>

## Supported Versions

Security updates target the latest `0.16.x` release line on `master`. Pre-`1.0.0` releases do not backport patches to earlier `0.15.x` or older snapshots.

| Release / Surface | Supported | Notes |
| :--- | :---: | :--- |
| GridLock `v0.16.x` (`>= 0.16.0`) | Supported | Current `0.x` release line (`v0.16.0` latest stable) |
| GridLock `< 0.16.0` | Unsupported | Upgrade to `v0.16.0` or newer |
| HPCDebug.com (`master`) | Supported | Continuously deployed static site on GitHub Pages |

## Reporting a Vulnerability

:::caution[Do not open public issues for security vulnerabilities]
Please report suspected security defects privately so maintainers can triage and patch them before public disclosure.
:::

- **GridLock IDE, Debugger (`ptrace` / GDB / LLDB / PMPI), or Plugin ABI:** Submit a private report via [GitHub Private Vulnerability Reporting on `bnorthern42/GridLock`](https://github.com/bnorthern42/GridLock/security/advisories/new).
- **HPCDebug.com Website, CI/CD Workflows, or Static Build:** Submit a private report via [GitHub Private Vulnerability Reporting on `bnorthern42/HPCDebug-Gridlock`](https://github.com/bnorthern42/HPCDebug-Gridlock/security/advisories/new).

When reporting an issue, include:

1. A minimal reproducible Proof of Concept (PoC) or affected URL/component.
2. Environment details (Linux distribution, Qt6/Clang version, MPI implementation, GDB/LLDB version, or browser/OS).
3. Impact assessment and any suggested remediation.

## Response & Safe Harbor

- **Triage SLA:** Maintainers aim to acknowledge private reports within **72 hours** and provide an initial severity and remediation assessment within **7 days**.
- **Safe Harbor:** Good-faith security research conducted on local sandboxes, disposable `--config-dir` profiles, or non-production environments without accessing third-party data or degrading public infrastructure is welcomed under coordinated disclosure.

For GridLock's full C99 Plugin ABI, Lua watchdog, `SafeFileLoader`, and `ptrace` threat model, see the [GridLock Upstream Security Policy](/docs/developer/project/security/).

</div>
