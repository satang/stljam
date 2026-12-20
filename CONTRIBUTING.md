# Contributing

Use Node.js 24 or newer. Run `npm test` before submitting a change. For viewer changes, also run `npm start` and `npm run demo`, then verify the affected interaction in a WebGL browser.

For repeatable visual checks, install the development browser with `npm install --no-save --package-lock=false playwright-core` and `npx playwright-core install chromium`, then run `node scripts/visual-review.mjs`. The script runs an isolated local server, checks review layouts and mouse gestures, and prints the temporary directory containing screenshots and an overview. Inspect those images after changing the UI.

When reporting a bug, include the StlJam version, Node.js version, operating system, and browser. For geometry or export issues, specify the file format and units and attach a small model only if you have permission to share it. The synthetic gearbox demo is a useful starting point for reproductions.

Keep source CAD files, private models, databases, and local review screenshots out of pull requests. Changes to an annotation format or review lifecycle should preserve historical batches and comments.

## Releases

Update the package version and add a matching heading to CHANGELOG.md. Push the commit and its matching stable version tag (for example, `v0.1.8`). The release workflow tests on Linux, Windows, and macOS, attaches the tarball and checksum to GitHub Releases, then publishes those same bytes to npm.

The npm package `@satang2/stljam` trusts `satang/stljam` through GitHub Actions OIDC in `release.yml`. Only the npm job requests an identity token. Keep direct publishing enabled for that workflow. No long-lived npm token is required.

After publishing, a separate job downloads the exact version anonymously from npm with a fresh cache, checks the GitHub release checksum, installs offline and checks the CLI version. It retries downloads while the registry propagates the package. If publication succeeded but verification failed, rerun the failed job. A retry of the npm job checks an existing version’s integrity before proceeding.

To verify the version in the selected branch’s `package.json` without publishing, use **Actions → Release → Run workflow** on the branch, or run `gh workflow run release.yml --ref main`. Only a matching stable version tag triggers publication.
