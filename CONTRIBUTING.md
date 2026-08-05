# Contributing

Thank you for helping improve Sports AI.

## Development Workflow

1. Fork the repository and create a feature branch.
2. Install frontend and backend dependencies.
3. Copy `.env.example` and `backend/.env.example` to local environment files.
4. Keep secrets, model checkpoints, uploads, logs, and build outputs out of Git.
5. Run linting, builds, and relevant tests before opening a pull request.

## Pull Request Checklist

- The change preserves existing application behavior unless the PR explicitly fixes a bug.
- Frontend build passes with `npm run build`.
- Backend build passes with `cd backend && npm run build`.
- Backend tests pass with `cd backend && npm test`.
- Documentation is updated for new configuration, API, or workflow changes.
