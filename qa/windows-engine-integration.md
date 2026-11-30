# Windows engine integration checkpoint

Base is `mutiny-media-windows-1.0.1` at `3403e8e767412240ec440e1b36f1bd0ac382d03b`. The tracked repository is a reconstruction workbench. The patch tool wires combined account add-ons into both `gatherCatalogAddons` and the existing play picker. The full project is recovered by the Windows workflow from run 43499763471, with an upstream and customization provenance check. The local download of the original artifact returned HTTP 403 from artifact storage. The historical Harbor and Compass repository URLs returned repository-not-found.

## Upstream revisions and integration decisions

| Repository | Branch and revision | Source inspected and implications |
| --- | --- | --- |
| [CloudStream](https://github.com/recloudstream/cloudstream) | `master` at `e8331f5d067547868a2aa6af966ba39c0918b2f3` | `app/src/main/java/com/lagradost/cloudstream3/plugins/PluginManager.kt` uses Android `PathClassLoader` and reads `manifest.json` and its `pluginClassName`. Resource-using plugins also depend on Android `AssetManager` and `Resources`. `BasePlugin`, `MainAPI` and `ExtractorApi` are under `library/src/commonMain/kotlin/com/lagradost/cloudstream3`. A Windows JVM cannot run DEX directly. Conversion would still require a compatible host ABI, dependencies and isolation. GPLv3 text is present. |
| [Stremio Core](https://github.com/Stremio/stremio-core) | `development` at `7335bc84a225fc5324b55a64a862c466cd7b5e14` | `src/addon_transport/http_transport/http_transport.rs` documents the manifest and resource path, encodes path components and extras, and handles the legacy transport separately. The Rust transport is parameterized by a host environment that supplies fetch and other platform integration. MIT. |
| [Stremio Add-on SDK](https://github.com/Stremio/stremio-addon-sdk) | `master` at `796ca01c87496df18315e73aab30fa7d87227296` | `src/getRouter.js` serves manifests plus declared resource routes with optional configuration and extras. Its Node server dependencies are unnecessary for the existing client. MIT. |
| [Stremio Web](https://github.com/Stremio/stremio-web) | `development` at `0c6b2599cbf3849543bdc0dcabaa8d9ae97c1aee` | `src/routes/Addons` and `src/core/types/models/InstalledAddons.d.ts` provide the UI and core model entry points. GPLv2 text is present. |
| [Nuvio Desktop](https://github.com/NuvioMedia/NuvioDesktop) | `Dev` at `ba5fa773593395ea17485427c656dfc0e2538ac2` | In `composeApp/src/commonMain/kotlin/com/nuvio/app`, `core/auth/AuthRepository.kt` uses Supabase email auth and handles expired JWTs. `features/addons/AddonTransportUrls.kt` constructs Stremio-compatible resource routes and preserves configured URL query parameters. Profiles have a separate repository and platform persistence. Native plugins have a separate Kotlin/JavaScript host with a desktop QuickJS dependency. GPLv3 text is present. |
| [Nuvio Mobile](https://github.com/NuvioMedia/NuvioMobile) | `cmp-rewrite` at `322f59447e1df6e18a2c6992ac601a1da946ce40` | The matching Compose source contains separate auth, profile and add-on repositories. This is the current default revision of that repository. GPLv3 text is present. |

The first change reuses Mutiny's existing account and add-on APIs. No upstream code was incorporated. If covered GPL code is later incorporated, review the actual distribution and linkage for license compatibility and applicable corresponding-source, notice and license obligations before shipping. A helper process alone does not settle those obligations. Reusing MIT implementations would still require retaining the applicable copyright and permission notice.

## Acceptance state

| Status | Scope |
| --- | --- |
| VERIFIED | Fixture tests for account add-on failure isolation, stable ordering, URL deduplication, disabled-provider handling, and rejection of in-flight results when the observed Stremio key or Nuvio profile changes. The profile check uses the existing index and signed-in flag. |
| IMPLEMENTED BUT UNTESTED | The changes enter the existing combined account collection used by catalog discovery and the playback picker. Full-app execution and live provider behavior must be verified on Windows. The collection still requires the existing combined-mode setting. |
| BLOCKED | Local full-source validation while artifact retrieval fails. Real account and playback acceptance requires the reconstructed Windows app, supported credentials where applicable, and authorized media. |
| NOT IMPLEMENTED | End-to-end CloudStream package lifecycle, validated executable runtime, Streamplay ABI verification, metadata, extractor and playback acceptance. Full Stremio and Nuvio auth/session and media acceptance, including Nuvio profile-specific cache/PIN behavior and native plugin execution. Three-engine search, progressive results, ranking, cancellation and verified playback. No live engine tests were run. |

The next checkpoint is a reconstruction build from the isolated branch. After source recovery, inspect the actual existing search and account stores and use their native lifecycle for cancellation, profile identity and provider diagnostics before broadening the collection API.
