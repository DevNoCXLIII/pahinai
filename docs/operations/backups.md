# Backups

The database is the only stateful service. Book covers are external URLs, and the rest of the stack is disposable.

## Create a backup

```bash
./scripts/backup-db.sh
```

This writes a custom-format PostgreSQL dump to `backups/pahinai-YYYYmmdd-HHMMSS.dump`.

Schedule it daily with cron, for example:

```cron
15 2 * * * cd /srv/pahinai && ./scripts/backup-db.sh >> /var/log/pahinai-backup.log 2>&1
```

Keep backups outside the host as well. A common pattern is to sync `backups/` to object storage after the script succeeds.

## Restore a backup

Restore during a maintenance window. The script stops the app and worker, restores the dump with `--clean --if-exists`, then starts them again.

```bash
./scripts/restore-db.sh backups/pahinai-20261202-021500.dump
```

Test a restore into a disposable database before relying on it. A backup is not proven until it has been restored at least once.

## What is not in the database

- Open Library cover images are remote URLs.
- Caddy certificates live in the `caddy_data` volume and are reissued automatically if lost.
- `.env.production` is not backed up by the database script. Store it in a secret manager or an encrypted password vault.
