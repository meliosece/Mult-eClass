# Mult-eClass Developer & Agent Notes

## Versioning Policy (Mandatory)

- **Default Version Bump Rule**: When creating a new version of Mult-eClass, **ONLY increment the smallest number (`z` in `x.y.z`)** unless the developer explicitly instructs otherwise.
  - Example progression: `1.1.3` → `1.1.4` → `1.1.5` → ... until the developer explicitly asks to advance to `1.2.x` or a new major version.
- Use `npm run version:bump` (which defaults to `patch` / `z` increment) to keep `package.json`, `package-lock.json`, `android/app/build.gradle` (`versionName` & `versionCode`), and `src/version.ts` synchronized, and document every release in `CHANGELOG.md`.
- Always preserve the strict air-gapped offline architecture (`npm run audit:security` and `npm test` must pass before pushing).
