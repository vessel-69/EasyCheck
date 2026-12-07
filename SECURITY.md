# Security Policy

EasyCheck is a local-first follower comparison app. Imported follower data is
parsed and compared in the browser and is never uploaded, so there is no
server-side data store to attack. The client code, import parsers, local
storage, and build pipeline are still in scope for security reports.

## Supported versions

EasyCheck is an unreleased MVP (`0.1.x`). Only the latest commit on `main` is
supported.

| Version | Supported |
| ------- | --------- |
| `0.1.x` (`main`) | Yes |
| Older commits and forks | No |

## Reporting a vulnerability

Please report security issues privately. Do not open a public issue with
exploit details.

- Preferred: [GitHub private vulnerability report](https://github.com/vessel-69/EasyCheck/security/advisories/new)
- If you cannot use advisories, open a regular issue asking for a private
  contact channel, without technical details.

Include the affected page, browser and OS, reproduction steps, impact, and a
proof of concept if you have one. Do not attach real Instagram exports, handles
you do not own, or other people's personal data.

### What to expect

- Acknowledgement within 3 business days.
- Initial assessment (accepted, needs information, or out of scope) within 7 days.
- A fix or mitigation plan and coordinated disclosure for accepted reports.
- Credit in the advisory if you want it.
- No bug bounty or payment is offered.

## Scope

In scope:

- XSS or HTML injection through imported files, usernames, or the profile label.
- Parser bugs with security impact: code execution, prototype pollution, or
  crashes on realistic exports.
- Leakage of imported data, saved comparisons, or the profile label to a third
  party.
- Service worker or cache behavior that exposes data beyond normal browser
  storage on a shared device.
- Supply-chain or build issues in dependencies or vendored assets.

Out of scope:

- Vulnerabilities in Instagram or Meta products.
- Social engineering, phishing, or physical access.
- Reports that require an already compromised device or malicious extension.
- Best-practice headers or scanner output without demonstrated impact.

## Security design

- No Instagram password, session cookie, API token, or login.
- Files are read with the File API and parsed locally; nothing is uploaded.
- Saved comparisons and the optional profile label live in
  IndexedDB/localStorage on the device.
- Icons are vendored at build time; the app makes no third-party runtime
  requests.
- EasyCheck never follows, unfollows, or messages anyone.

## Privacy

EasyCheck does not collect, transmit, sell, or share personal data. There is no
account system, analytics, advertising, or tracking.

Data that stays on the device:

- Imported follower and following files (held in memory, never persisted).
- Saved comparisons and the optional profile label (IndexedDB/localStorage).
- Preferences such as theme and auto-save.

Delete saved comparisons in History, or remove everything with
Settings > Clear all local data. Clearing site data in the browser also
removes it.

If you visit a hosted deployment, the hosting provider may process standard
request logs (IP address, user agent, timestamps) to serve the site. That
happens at the host, not in the app; self-hosting avoids it.

Privacy questions can go in a regular issue.
