# Cabinet Plan QA Lab

A small full-stack demo that combines synthetic cabinet room plans, previews the measurements being carried over, and prevents export if a rule fails. An original demonstration using a self-defined XML format and fictional room data.

## Run on Windows

Requires .NET 8 SDK and Node.js 22.

```powershell
Push-Location ui
npm.cmd ci
npm.cmd run build
Pop-Location
dotnet run --urls http://127.0.0.1:5186
```

Open http://127.0.0.1:5186. Click **Valid plans → Preview merge → Export XML**. Then select **Duplicate room → Preview merge** to see the row-level issue and disabled export. You can also upload the XML files under fixtures. The API validates in memory and does not write or transmit plans to outside services.

## Demo screenshots

| Valid merge | Duplicate room blocked |
| --- | --- |
| ![Kitchen and bath retain their measurements](docs/screenshots/01-valid-merge.png) | ![Duplicate room issue with the source file and disabled export](docs/screenshots/02-duplicate-blocked.png) |

[View the mobile layout](docs/screenshots/03-mobile-review.png) · [Validation rules and acceptance criteria](rules.md)

### How it works

1. React reads two to eight XML files and sends them to the local ASP.NET Core API.
2. The API validates the demo schema and room dimensions, preserves the original measurement text, and reports duplicates with the affected source filename and line.
3. The UI previews accepted rooms. Export is enabled only when the entire input passes validation.

This is a portfolio demo, not a CAD reader. It uses fictional inputs and an original XML format; it does not require a database, credentials, or proprietary tooling.

## Verification

```powershell
Push-Location ui
npm.cmd exec -- playwright install chromium
npm.cmd run test:e2e
Pop-Location
```

The Playwright setup starts or reuses the server on port 5186. Build the UI before running the tests. Reports go to ui/playwright-report. Failures retain traces, screenshots, and video. See [rules.md](rules.md) for the acceptance rules. No external services or credentials are needed.

**Stack:** ASP.NET Core / C# · React · Playwright · GitHub Actions.