# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.3] - Unreleased

### Fixed
- Fixed `source` field always returning 'gps': now correctly maps API's `lookupSource` value "ip geolocation" (with space) to "ip"
- Changed GPS `maximumAge` from 60000ms to 0 for fresh location fixes as required by fair-use policy
- Added `AbortController` to prevent state updates after component unmount
- Added specific error message for HTTP 402 (fair-use policy violation)

### Added
- LICENSE file (MIT)
- CHANGELOG.md
- Comprehensive CI workflow with linting, type checking, build verification, and unit tests
- Automated npm release workflow with trusted publishing (OIDC)

### Changed
- Updated README to remove unverified marketing claims
- Updated README with correct fair-use policy documentation
- Improved error handling for edge cases

## [1.1.2] - 2024

Initial published version.
