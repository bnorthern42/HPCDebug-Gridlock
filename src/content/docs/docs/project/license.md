---
title: "License"
description: "MIT License terms for HPCDebug.com, documentation examples, and the GridLock IDE & Debugger, plus trademark reservations."
editUrl: "https://github.com/bnorthern42/HPCDebug-Gridlock/blob/master/LICENSE"
sidebar:
  label: "License"
  order: 5
---

<div data-pagefind-body>

<span hidden data-pagefind-filter="kind:project"></span>
<span hidden data-pagefind-meta="title:License"></span>

HPCDebug.com and GridLock are open-source software licensed under the **MIT License**.

## 1. Website, Documentation & Examples (`HPCDebug.com`)

The Astro/Starlight website source code, documentation portals, tutorials, and code examples in [`bnorthern42/HPCDebug-Gridlock`](https://github.com/bnorthern42/HPCDebug-Gridlock/blob/master/LICENSE) are licensed under the **MIT License** (Copyright &copy; 2026 Brad Northern (`bnorthern42`)).

## 2. GridLock IDE & Debugger (`bnorthern42/GridLock`)

The native C++23 / Qt6 GridLock IDE, parallel MPI/OpenMP debugger, PMPI sidecar, and C99 Plugin ABI headers in [`bnorthern42/GridLock`](https://github.com/bnorthern42/GridLock/blob/master/LICENSE) are also licensed under the **MIT License** (Copyright &copy; 2026 `bnorthern42`).

## 3. Trademarks & Branding

The `GridLock` and `HPCDebug.com` names, application icons, logos, and visual identity remain reserved and are not granted under the MIT License. Modified forks or third-party redistributions must not use these marks in a way that implies official endorsement.

## 4. Third-Party & Optional Runtime Attributions

- **LLNL Caliper (Optional External Runtime Integration):** GridLock optionally launches instrumented targets with `CALI_CONFIG` / `CALI_USE_OMPT` / optional `LD_PRELOAD` and reads `.cali` files via `cali-query` at runtime without bundling or requiring `libcaliper` at build time. Caliper ([`LLNL/Caliper`](https://github.com/LLNL/Caliper)) is licensed under the **BSD 3-Clause License**, `Copyright (c) 2015-2024, Lawrence Livermore National Security, LLC. All rights reserved.` (release ID `LLNL-CODE-678900`). LLNL / Lawrence Livermore National Security, LLC does not endorse or sponsor GridLock.
- **kitpp (`v0.1.0`):** C++ utility and structured terminal logging library ([`bnorthern42/Kitpp`](https://github.com/bnorthern42/Kitpp)), `Copyright (c) 2025 Brad Northern`, **MIT License**, vendored in `third_party/kitpp/`.

## Full MIT License Text

```text
MIT License

Copyright (c) 2026 Brad Northern (bnorthern42)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

</div>
