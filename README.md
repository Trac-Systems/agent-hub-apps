# AgentHub apps

The signed list of apps that [AgentHub](https://github.com/Trac-Systems/agent-hub) offers.

AgentHub never ships its own list. Once an hour it reads the **latest release** of this repository:

- `index.json`: every app with its pinned version, GitHub tag and the SHA-256 of the release archive,
- `index.json.sig`: an Ed25519 signature over `index.json`.

AgentHub checks the signature against the public key it was built with:
`ed25519:KEJIom45FwmC0ECIrX0u6IlYctwAmh9S0nvnE3f1mek=`. A list with a bad signature is ignored.
An app that is new in the list shows up as a new app. A higher version shows up as an update.

## Contents

- `manifests/<app id>.json`: the AgentHub manifest (`agenthub.json`) of the app's current release.
- `scripts/publish.sh`: builds `index.json` from the manifests, checks each release archive, signs the list offline
  and publishes a new release. The signing key never leaves the maintainer's machine. CI does not sign.

## Adding or updating an app

Open a pull request that adds or changes `manifests/<app id>.json`. Its `source` must point to a tagged GitHub release
of the app. The maintainers review the app, merge the pull request and publish a new signed list release.
