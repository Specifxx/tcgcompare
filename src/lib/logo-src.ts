// The logo's address, with its version. /icon.svg is Next's app icon (src/app/icon.svg) and Next serves it with
// "public, immutable, max-age=31536000", so a browser that saw the old mark keeps it for a year unless the address changes
// (Bill's phone still showed the 2026-11 cube on 11 Dec, two weeks after the hand of cards shipped). The version is the first
// 8 hex characters of the file's SHA-256; tests/logo-src.test.ts fails when the file changes and this does not.
export const LOGO_VERSION = "9bf4be86";
export const LOGO_SRC = `/icon.svg?v=${LOGO_VERSION}`;
