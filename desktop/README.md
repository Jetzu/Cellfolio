# Building desktop releases

Use Node 22.13 or later with npm. From the repository root, run `npm ci`, `npm run check` and `npm run desktop:build`. The app is packaged from a clean staging directory, independent of user projects and website credentials. Electron Packager obtains Electron 45.8.1. You can point ELECTRON_ZIP_DIR at a directory containing verified official Electron ZIP files. Build one target with `node desktop/package.mjs linux-x64` or any of darwin-arm64, darwin-x64 and win32-x64.

- **Universal Mac** — run `python3 desktop/universal.py release/Cellfolio.app` on a fresh output path. The Python tool will check both slice headers, align Mach-O offsets and combine V8 snapshots. Apply an appropriate Mac signature after assembly. For local ad hoc development builds use `rcodesign sign release/Cellfolio.app`, then `python3 desktop/verify_macos.py release/Cellfolio.app`. Preserve symbolic links when creating ZIPs. Distribution with Apple notarization requires an Apple Developer ID, a signed build with appropriate Electron entitlements, and Apple notarization. The Python check verifies code pages only.
- **Windows x64** — from release/, run `python3 ../desktop/windows.py` and `wixl -a x64 -o Cellfolio-Windows-x64.msi Cellfolio.wxs`. This produces a per-user package. Increment the version in windows.py for a new build.
- **Debian or Ubuntu x64** — from the project root run `python3 desktop/installers.py`. This requires dpkg-deb. For a clean release use a fresh output directory.
- **Checks** — launch the executable with `--smoke-test` to test the packaged editor in a temporary profile. On a headless Linux machine use `--ozone-platform=headless --disable-gpu --smoke-test`. Use `--mcp` to run a stdio session against the regular desktop project store.

The icon packs are checked in. Rebuilding them is optional. For the structural illustrations, obtain PDB-format gzip files corresponding to accessions.txt from the RCSB PDB data archive. Use uppercase IDs and the suffix .pdb.gz. Run `python3 desktop/proteins.py <records> <svg-directory>` with NumPy installed. Use `node desktop/collections.mjs <trusted-Bioicons-static-icons-folder> <svg-directory>` to regenerate the extra packs. Check artwork, attribution and stable icon keys before distributing an updated catalog. Source licenses are included in each catalog entry. The cell drawings are generated directly in public/art.js.


## On-device chat and additional artwork

Build the Apple silicon version on a Mac with Xcode 26 or later for the Foundation Models helper. The packager compiles desktop/Assistant.swift and includes it in Contents/Resources. Sign the helper and the app after packaging. Builds from other hosts omit this helper and can use local Ollama. The packaged smoke test uses a sample request when Apple Intelligence is available.

The checked-in library is sufficient to build. To append missing icons, run node scripts/expand-art.mjs with the extracted healthicons 3.1.0 public/icons directory and Bioicons static/icons directory. The importer keeps existing keys, filters sources, checks rendered artwork, then writes new packs. Review new authors and license fields before distribution.
