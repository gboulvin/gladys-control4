# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.2.0] - 2026-12-09

## [1.1.0] - 2026-12-09

### Added

- Control4 lights (on/off and brightness) discovered and controlled locally, with a periodic refresh.
- Scene triggers _Light switched on or off_ and _Controller connection changed_.
- Scene actions _Set a light_ and _Refresh the lights_, and the _Control4 lights_ dashboard widget.
- "Test the connection" button, and en/fr/de/es texts and documentation.

### Removed

- The template demo devices, weather driver and their manifest entries.

[Unreleased]: https://github.com/gboulvin/gladys-control4/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/gboulvin/gladys-control4/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-control4/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-control4/releases/tag/v1.1.0
