# Security Policy

## Supported Versions

We release patches for security vulnerabilities. Which versions are eligible
for receiving such patches depends on the CVSS v3.0 rating:

| Version | Supported |
|---------|-----------|
| 0.2.x   | ✅ Active development |
| < 0.2   | ❌ Not supported |

## Reporting a Vulnerability

We take the security of LotusNexus seriously. If you discover a security
vulnerability, we appreciate your help in disclosing it to us responsibly.

**Please do NOT report security vulnerabilities through public GitHub issues.**

Instead, please report them via email to:

**https://github.com/pony4iam/lotusnexus/security/policy**

### What to include

To help us triage and fix the issue quickly, please provide:

- **Type of issue** (e.g., SQL injection, authentication bypass, privilege escalation)
- **Affected component** (e.g., API endpoint, authentication module, permission system)
- **Steps to reproduce** — a minimal, reproducible example
- **Potential impact** — what an attacker could achieve
- **Suggested fix** (if applicable)

### Response Timeline

We aim to acknowledge your report within **48 hours** and will provide an
initial assessment within **5 business days**. We'll keep you informed of our
progress throughout the fix process.

| Step | Estimated Time |
|------|---------------|
| Acknowledgment | 48 hours |
| Initial assessment | 5 business days |
| Fix development | 14–30 days (depends on severity) |
| Public disclosure | After fix is released |

### Disclosure Policy

- We will acknowledge receipt of your vulnerability report.
- We will investigate and determine the severity and impact.
- We will fix the issue and release a patch as soon as possible.
- We will notify you when the fix is released.
- We will publicly disclose the vulnerability after the fix is available.

We ask that you refrain from public disclosure until we have released a fix,
so we can protect users who may not be able to update immediately.

### Recognition

We believe in recognizing the security research community. With your permission,
we will acknowledge your contribution in our release notes and security
advisories.

## Security Best Practices for Deployments

When deploying LotusNexus in production:

1. **Use HTTPS** — always terminate TLS at your reverse proxy.
2. **Set strong secrets** — configure `SECRET_KEY` and API key settings.
3. **Enable authentication** — do not run with auth disabled in production.
4. **Restrict database access** — use a dedicated PostgreSQL user with minimal
   privileges.
5. **Enable audit logging** — configure the audit module to track all
   knowledge-base operations.
6. **Use rate limiting** — the built-in rate limiter helps prevent abuse.
7. **Configure OpenFGA** — for fine-grained permission control.
8. **Keep dependencies updated** — regularly apply updates to LotusNexus and
   its dependencies.

## Supported Security Features

- **Authentication**: JWT-based session management, API key authentication
- **Authorization**: OpenFGA-based fine-grained access control (RBAC/ReBAC)
- **Rate Limiting**: Per-user and per-IP rate limiting
- **Audit Logging**: Comprehensive audit trail for all knowledge operations
- **Input Validation**: Strict parameter validation on all API endpoints
- **Password Policies**: Configurable password strength requirements
- **Account Lockout**: Automatic lockout after repeated failed login attempts
- **CORS Protection**: Configurable CORS policies
- **Security Headers**: Automatic security header injection

For questions or concerns, please contact **https://github.com/pony4iam/lotusnexus/security/policy**.
