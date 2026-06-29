# Contributing to LotusNexus

Thank you for your interest in contributing to LotusNexus! We welcome contributions from everyone. This document outlines the process for contributing to the project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [How to Contribute](#how-to-contribute)
  - [Reporting Bugs](#reporting-bugs)
  - [Suggesting Features](#suggesting-features)
  - [Submitting Changes](#submitting-changes)
- [Development Setup](#development-setup)
- [Code Style & Standards](#code-style--standards)
- [Pull Request Process](#pull-request-process)
- [Commit Message Guidelines](#commit-message-guidelines)

## Code of Conduct

This project adheres to the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code. Please report unacceptable behavior to the project maintainers.

## Getting Started

1. Fork the repository on GitHub.
2. Clone your fork locally:
   ```bash
   git clone https://github.com/your-username/lotusnexus.git
   cd lotusnexus
   ```
3. Set up the development environment (see [Development Setup](#development-setup)).
4. Create a branch for your changes:
   ```bash
   git checkout -b feature/your-feature-name
   ```

## How to Contribute

### Reporting Bugs

Before submitting a bug report, please check the [issue tracker](https://github.com/nousresearch/lotusnexus/issues) to see if the issue has already been reported. If not, create a new issue using the [Bug Report template](.github/ISSUE_TEMPLATE/bug_report.md).

When reporting a bug, include:

- A clear, descriptive title
- Steps to reproduce the issue
- Expected behavior vs actual behavior
- Environment details (OS, Python version, database version)
- Logs or error messages, if applicable

### Suggesting Features

Feature suggestions are welcome! Please use the [Feature Request template](.github/ISSUE_TEMPLATE/feature_request.md) and include:

- A clear description of the feature
- The problem it solves or the use case it addresses
- Any alternative solutions you've considered
- Example API or configuration, if applicable

### Submitting Changes

1. Ensure your code follows the [Code Style & Standards](#code-style--standards).
2. Write or update tests to cover your changes.
3. Ensure all tests pass.
4. Update documentation as needed.
5. Submit a pull request using the [PR template](.github/PULL_REQUEST_TEMPLATE.md).

## Development Setup

### Prerequisites

- Python 3.11 or 3.12
- PostgreSQL 16+
- OpenFGA (optional, for permissions)

### Local Setup

```bash
# Clone the repo
git clone https://github.com/nousresearch/lotusnexus.git
cd lotusnexus

# Create a virtual environment
python3 -m venv venv
source venv/bin/activate

# Install in development mode
pip install -e ".[dev]"

# Set up the database
createdb lotusnexus_dev
# Or configure via DATABASE_URL environment variable
```

### Running Tests

```bash
# Run all tests
pytest

# Run with verbose output
pytest -v

# Run a specific test file
pytest tests/test_full.py -v
```

### Linting & Formatting

```bash
# Check linting
ruff check .

# Check formatting
ruff format --check .

# Auto-fix lint issues
ruff check --fix .

# Auto-format code
ruff format .
```

## Code Style & Standards

- **Language**: Python 3.11+
- **Formatter**: [Ruff](https://docs.astral.sh/ruff/) — run `ruff format .` before committing
- **Linter**: [Ruff](https://docs.astral.sh/ruff/) — all checks enabled, run `ruff check .` before committing
- **Type Hints**: All public functions and methods must have type annotations
- **Async**: Use `async def` for all I/O-bound functions
- **Docstrings**: Use Google-style docstrings for public APIs
- **Testing**: Use `pytest` with `pytest-asyncio` for async tests
- **Imports**: Sort imports with `ruff check --select I --fix .`

## Pull Request Process

1. Ensure your branch is up to date with `main`:
   ```bash
   git fetch origin
   git rebase origin/main
   ```
2. Run the full test suite and lint checks locally.
3. Push your branch and open a Pull Request.
4. Fill out the PR template completely.
5. A maintainer will review your changes. Address any feedback promptly.
6. Once approved, your PR will be squashed and merged.

### PR Review Criteria

- Code quality and adherence to style guidelines
- Test coverage (new features must include tests, bug fixes must include regression tests)
- Documentation updates
- No breaking changes without discussion first
- Performance considerations for hot paths

## Commit Message Guidelines

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <short summary>

[optional body]

[optional footer]
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`, `build`

Examples:
- `feat(kb): add full-text search support`
- `fix(auth): resolve session expiry edge case`
- `docs(readme): update quickstart instructions`
- `test(api): add integration tests for audit endpoints`

---

Thank you for contributing to LotusNexus! 🚀
