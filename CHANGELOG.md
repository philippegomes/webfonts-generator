0.5.0

* Require Node.js 18+.
* Replace deprecated dependencies (`q`, `underscore`, `mkdirp`) with native APIs.
* Update font generation libraries (`svgicons2svgfont`, `svg2ttf`, `ttf2woff`, `ttf2eot`).
* Replace native `ttf2woff2` with pure-JS `wawoff2` (no native build step).
* Replace `new Buffer()` with `Buffer.from` / `Buffer.alloc`.
* Return a Promise when no callback is provided (callback API still supported).
* Fix HTML preview font URLs (`cssFontsUrl` instead of broken `cssFontPath`).
* Update SCSS template for modern Dart Sass (`!default` instead of `!global`).
* Replace Travis CI with GitHub Actions.
* Replace `node-sass` with `sass` in tests.

0.4.0

* Add woff2 support.
* Update dependencies.
* Deprecate baseClass in favor of a more powerful baseSelector.

0.3.4

* Fix support for URLs to fonts in style files (#10).
	Option 'cssFontsPath' is deprecated. New option is 'cssFontsUrl'.

0.3.3

* Update deps

0.3.2

* Add options 'formatOptions'.

0.3.0

* Add option 'writeFiles'.

0.2.4

* Add hashes to font urls.
* Fix backslashes in urls on Windows.

0.2.0

* Option `cssTemplatePath` replaced with object `webfontsGenerator.templates`
* Option `templateOptions` now extends defaults, not replaces.

0.1.2 &ndash; Added generating SCSS mixins:

* Added options `cssTemplatePath`
* Added SCSS template

0.1.1 &ndash; Fix bug with options.codepoints and multiple calls

0.1.0 &ndash; Added generating HTML previews:

* Renamed option `cssTemplateData` to `templateOptions`.
* Renamed option `destCss` to `cssDest`.
* Added options `css`, `html`, `htmlTemplate`, `htmlDest`.

0.0.0 &ndash; Initial release.
