var fs = require('fs')
var path = require('path')

var generateFonts = require('./generateFonts')
var renderCss = require('./renderCss')
var renderHtml = require('./renderHtml')

var TEMPLATES_DIR = path.join(__dirname, '..', 'templates')
var TEMPLATES = {
	css: path.join(TEMPLATES_DIR, 'css.hbs'),
	scss: path.join(TEMPLATES_DIR, 'scss.hbs'),
	html: path.join(TEMPLATES_DIR, 'html.hbs')
}

var DEFAULT_TEMPLATE_OPTIONS = {
	baseSelector: '.icon',
	classPrefix: 'icon-'
}

var DEFAULT_OPTIONS = {
	writeFiles: true,
	fontName: 'iconfont',
	css: true,
	cssTemplate: TEMPLATES.css,
	html: false,
	htmlTemplate: TEMPLATES.html,
	types: ['eot', 'woff', 'woff2'],
	order: ['eot', 'woff2', 'woff', 'ttf', 'svg'],
	rename: function(file) {
		return path.basename(file, path.extname(file))
	},
	formatOptions: {},
	/**
	 * Unicode Private Use Area start.
	 * http://en.wikipedia.org/wiki/Private_Use_(Unicode)
	 */
	startCodepoint: 0xF101,
	normalize: true
}

function assign(target) {
	var sources = Array.prototype.slice.call(arguments, 1)
	sources.forEach(function(source) {
		if (!source) return
		Object.keys(source).forEach(function(key) {
			target[key] = source[key]
		})
	})
	return target
}

var webfont = function(options, done) {
	if (options.cssFontsPath) {
		console.log('Option "cssFontsPath" is deprecated. Use "cssFontsUrl" instead.')
		options.cssFontsUrl = options.cssFontsPath
	}

	options = assign({}, DEFAULT_OPTIONS, options)

	var promise = new Promise(function(resolve, reject) {
		if (options.dest === undefined) {
			return reject(new Error('"options.dest" is undefined.'))
		}
		if (options.files === undefined) {
			return reject(new Error('"options.files" is undefined.'))
		}
		if (!options.files.length) {
			return reject(new Error('"options.files" is empty.'))
		}

		// We modify codepoints later, so we can't use same object from default options.
		if (options.codepoints === undefined) options.codepoints = {}

		options.names = options.files.map(options.rename)
		if (options.cssDest === undefined) {
			options.cssDest = path.join(options.dest, options.fontName + '.css')
		}
		if (options.htmlDest === undefined) {
			options.htmlDest = path.join(options.dest, options.fontName + '.html')
		}

		// Warn about using deprecated template options.
		if (options.templateOptions) {
			for (var key in options.templateOptions) {
				var value = options.templateOptions[key]
				if (key === 'baseClass') {
					console.warn("[webfont-generator] Using deprecated templateOptions 'baseClass'. Use 'baseSelector' instead.")
					options.templateOptions.baseSelector = '.' + value
					delete options.templateOptions.baseClass
					break
				}
			}
		}

		options.templateOptions = assign({}, DEFAULT_TEMPLATE_OPTIONS, options.templateOptions)

		// Generates codepoints starting from `options.startCodepoint`,
		// skipping codepoints explicitly specified in `options.codepoints`
		var currentCodepoint = options.startCodepoint
		var codepointsValues = Object.keys(options.codepoints).map(function(name) {
			return options.codepoints[name]
		})
		function getNextCodepoint() {
			while (codepointsValues.indexOf(currentCodepoint) !== -1) {
				currentCodepoint++
			}
			var res = currentCodepoint
			currentCodepoint++
			return res
		}
		options.names.forEach(function(name) {
			if (!options.codepoints[name]) {
				options.codepoints[name] = getNextCodepoint()
			}
		})

		generateFonts(options)
			.then(function(result) {
				if (options.writeFiles) writeResult(result, options)

				result.generateCss = function(urls) {
					return renderCss(options, urls)
				}
				resolve(result)
			})
			.catch(reject)
	})

	if (typeof done === 'function') {
		promise.then(function(result) {
			done(null, result)
		}, function(err) {
			done(err)
		})
		// Avoid unhandled rejection when callers only use the callback API.
		promise.catch(function() {})
	}

	return promise
}

function writeFile(content, dest) {
	fs.mkdirSync(path.dirname(dest), { recursive: true })
	fs.writeFileSync(dest, content)
}

function writeResult(fonts, options) {
	Object.keys(fonts).forEach(function(type) {
		var filepath = path.join(options.dest, options.fontName + '.' + type)
		writeFile(fonts[type], filepath)
	})
	if (options.css) {
		var css = renderCss(options)
		writeFile(css, options.cssDest)
	}
	if (options.html) {
		var html = renderHtml(options)
		writeFile(html, options.htmlDest)
	}
}

webfont.templates = TEMPLATES

module.exports = webfont
