# Reviewed by Trac

Add one JSON file per reviewed community app version, such as `sample-app@1.2.0.json`. Use the app ID, version, GitHub repository and exact release tag. `archiveSha256` covers the GitHub source tarball for that tag, and `manifestSha256` covers the original bytes of the release's `agenthub.json` asset. Use lowercase SHA-256 hex and a UTC ISO timestamp for `reviewedAt`. `notes` is optional.

The builder downloads and checks the release, then generates `nativeFiles` from the tarball. You can also supply `nativeFiles` in the input to require an exact match to your review. Use release-relative paths and lowercase SHA-256 hex. A reviewed install must have precisely this native inventory on the installed system, including files added during setup. Official app IDs are reserved.

Use `revocations.json` for an array of `{ "id", "version", "reason", "at" }` records. A revocation blocks the named community app version regardless of its source. Use UTC ISO timestamps for `at`. Keep the revocation listed while it applies, and remove any corresponding reviewed app file when withdrawing the release.

Publish with `KEY` pointing to the official list private PEM and `REVIEWED_KEY` pointing to the separate reviewed-list private PEM. The matching reviewed public key belongs in `PINNED_REVIEWED_KEY` in AgentHub's `src/sources/reviewed.mjs`. Each new list release has both signed lists.
