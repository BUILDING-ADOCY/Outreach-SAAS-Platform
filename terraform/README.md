# Terraform Skeleton

This folder is a production deployment contract, not a completed environment module set. It defines the approved interfaces for:

- app service or container hosting
- PostgreSQL
- Redis
- secrets injection
- baseline observability destinations

The current repository is still deployed primarily through Docker or PM2. The Terraform folder exists so the next infrastructure pass can proceed without inventing new contracts ad hoc.

## Layout

- `main.tf`: wires the module contracts together
- `variables.tf`: shared environment inputs
- `outputs.tf`: canonical outputs exposed to deployment tooling
- `modules/*`: contract modules for the next infra implementation phase
- `environments/*.tfvars.example`: staging and production input examples
