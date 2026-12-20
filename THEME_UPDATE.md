# Abenext Theme

Six desk themes: Water, Abenext, Elastic, Royal, Emerald, Titanium. Existing company logo is retained across themes. Built-in Frappe preferences remain valid internally but are hidden in the custom picker. Users on removed themes should select a new theme after deployment. No public website hooks changed. Back up the existing app and site before replacing files. Run bench build --app abenext_theme, bench --site amnaelastic.com migrate, bench --site amnaelastic.com clear-cache, bench restart. Browser hard refresh.

This package uses the new technical app ID `abenext_theme`. Do not install alongside the previous theme app without reviewing migration requirements.
