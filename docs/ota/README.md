# Reaching devices that are still on an older build

The app is **not** distributed through the Play Store or App Store — releases are
GitHub APKs — so there is no store-driven "update available" prompt. Two channels
exist, and only one of them actually works today.

## Works: an EAS Update pinned to the old runtime version

`app.json` uses `runtimeVersion: { policy: "appVersion" }` and
`updates.checkAutomatically: "ON_LOAD"`, so a running build polls
`u.expo.dev/<projectId>` for bundles matching **its own** runtime version.

That means you can push new JavaScript to old installs by publishing from the
**old sources**, pinned to the old runtime:

```bash
git worktree add "$TMPDIR/mg-gate-100" <commit-of-old-release>
cd "$TMPDIR/mg-gate-100" && npm ci --ignore-scripts
# add docs/ota/1.0.0-update-gate.tsx to src/components and mount it in src/app/_layout.tsx
EAS_NO_VCS=1 npx eas-cli@latest update --branch production --environment production \
  --message "Show update prompt for <new version>" --non-interactive
```

The CLI prints the published `Runtime version`, which must equal the old release's
version. Devices on the old build download it on next launch; the built-in
`UpdatePrompt` then asks them to restart, and after the restart the gate appears.

Keep the publish on the old sources. The current sources use native modules the old
binary does not contain (e.g. `@react-native-community/datetimepicker`), and an
update carrying them would crash on launch.

Published so far:

| Target runtime | Update group | Purpose |
| --- | --- | --- |
| 1.0.0 | `37b7e4da-2366-48c9-b452-90b9629340c7` | "Version 1.1.0 is ready" gate |
| 1.0.0 | `7e21ec27-e67e-40cf-b7ce-4ee08e222139` | Repointed the 1.0.0 gate at 1.1.1 (push-enabled build) |
| 1.1.0 | `68f14bc5-6179-4be4-a95b-3f5c17ad593b` | Gate for 1.1.0 devices pointing at 1.1.1 |

## Push notifications (from 1.1.1)

FCM is configured for the push-enabled build:

- `app.json` sets `android.googleServicesFile`; the file is resolved from the EAS
  environment at build time and never committed (it is gitignored).
- Devices register an Expo push token via `POST /push/register`.
- `POST /push/broadcast` (admin-only) sends the message to every registered token.

Builds older than 1.1.1 predate push support and cannot receive a broadcast, so
use the update gate above to notify them instead.
