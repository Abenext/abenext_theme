### Abenext Theme

Abenext Theme uses the technical app ID `abenext_theme`. This package is for new installations, not an in-place upgrade of the previous app.

Eight custom Desk themes: Water, Abenext, Elastic, Royal, Emerald, Titanium, Amber (saved as `channeltek`) and Test, plus the three native Frappe themes.

Only the selected full theme stylesheet in `abenext_theme/public/css/desk/` is loaded. See [Desk design and maintenance](docs/fast-desk.md).

### Installation

You can install this app using the [bench](https://github.com/frappe/bench) CLI:

```bash
cd $PATH_TO_YOUR_BENCH
bench get-app --branch main https://github.com/Abenext/abenext_theme.git
bench --site YOUR_SITE install-app abenext_theme
```

### Contributing

This app uses `pre-commit` for code formatting and linting. Please [install pre-commit](https://pre-commit.com/#installation) and enable it for this repository:

```bash
cd apps/abenext_theme
pre-commit install
```

Pre-commit is configured to use the following tools for checking and formatting your code:

- ruff
- eslint
- prettier
- pyupgrade

### CI

This app can use GitHub Actions for CI. The following workflows are configured:

- CI: Installs this app and runs unit tests on every push to `develop` branch.
- Linters: Runs [Frappe Semgrep Rules](https://github.com/frappe/semgrep-rules) and [pip-audit](https://pypi.org/project/pip-audit/) on every pull request.


### License

mit
