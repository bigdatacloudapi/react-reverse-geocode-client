# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-12-09

### Fixed
- Fixed `source` field always returning 'gps': now correctly maps API's `lookupSource` value "ip geolocation" (with space) to "ip"
- Changed GPS `maximumAge` from 60000ms to 0 for fresh location fixes as required by fair-use policy
- Added `AbortController` to prevent state updates after component unmount
- Added specific error message for HTTP 402 (fair-use policy violation)
- Fixed stale loading state when refresh() is called multiple times

### Added
- LICENSE file (MIT)
- CHANGELOG.md
- Comprehensive CI workflow with linting, type checking, build verification, and unit tests
- Automated npm release workflow with trusted publishing (OIDC)
- Added optional fields to LocationData: `localityLanguageRequested`, `fips`, `csdCode`, `isoName`
- Made `postcode` and `plusCode` optional to match actual API responses

### Changed
- **BREAKING** (type-only; no runtime change): `LocationData.lookupSource` type changed from `"coordinates" | "ipGeolocation"` to `"coordinates" | "ip geolocation"` to match actual API response
- **BREAKING** (type-only; no runtime change): Several LocationData fields now optional: `postcode`, `plusCode`, `localityLanguageRequested`, `fips`, `csdCode`
- Updated README to remove unverified marketing claims
- Updated README with correct fair-use policy documentation
- Improved error handling for edge cases

## [1.1.2] - 2026-03-22
