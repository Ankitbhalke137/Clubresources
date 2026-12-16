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

## Does not work yet: push notifications

`POST /push/broadcast` exists and is admin-only, but there is nothing to broadcast
to:

- No `google-services.json` / `android.googleServicesFile` is configured, so no
  Android device can obtain an Expo push token. `registerForPushNotificationsAsync`
  swallows the failure and returns `null`.
- Both production builds are Android, so the only tokens ever registered came from
  an iOS development client (1 row in `push_tokens`).

To make push real: create a Firebase project, add the Android app
`com.clubresources.app`, then upload the FCM V1 service account key with
`npx eas-cli@latest credentials --platform android`, and add
`"googleServicesFile": "./google-services.json"` under `expo.android`.
