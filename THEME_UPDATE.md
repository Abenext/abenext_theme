# Abenext Theme updates

Current architecture: eight full custom themes and three native Frappe themes.
Only one full theme CSS is loaded per selected custom theme. For visual changes
edit the corresponding file under `abenext_theme/public/css/desk/`.

See [Desk design and maintenance](docs/fast-desk.md) for Lite/Classic options and
paused feature status.

Back up the existing checkout and sites before a production rollout. For this
CSS/JS cleanup, pull the new commit, run `bench build --app abenext_theme`,
clear site and website caches, and restart Bench. Hard-refresh the browser.
No database migration is needed for the cleanup itself. Do not uninstall apps
or delete site data as part of this update.
