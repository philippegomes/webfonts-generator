var fs = require('fs')
var path = require('path')
var assert = require('assert')

var sass = require('sass')
var readChunk = require('read-chunk')
var getFileType = require('file-type')

var webfontsGenerator = require('../src/index')

function extend(target) {
	var sources = Array.prototype.slice.call(arguments, 1)
	sources.forEach(function(source) {
		if (!source) return
		Object.keys(source).forEach(function(key) {
			target[key] = source[key]
		})
	})
	return target
}

describe('webfont', function() {
	this.timeout(20000)

	var SRC = path.join(__dirname, 'src')
	var DEST = path.join(__dirname, 'dest')

	var FILES = fs.readdirSync(SRC).map(function(file) {
		return path.join(SRC, file)
	})

	var TYPES = ['ttf', 'woff', 'woff2', 'eot', 'svg']
	var FONT_NAME = 'fontName'

	var OPTIONS = {
		dest: DEST,
		files: FILES,
		fontName: FONT_NAME,
		types: TYPES
	}

	before(function() {
		fs.mkdirSync(DEST, { recursive: true })
	})

	afterEach(function() {
		if (!fs.existsSync(DEST)) return
		fs.readdirSync(DEST).forEach(function(file) {
			fs.unlinkSync(path.join(DEST, file))
		})
	})

	it('generates all fonts and css files', function(done) {
		webfontsGenerator(OPTIONS, function(err) {
			if (err) return done(err)

			var destFiles = fs.readdirSync(DEST)
			TYPES.forEach(function(type) {
				var filename = FONT_NAME + '.' + type
				var filepath = path.join(DEST, filename)
				assert(destFiles.indexOf(filename) !== -1, type + ' file exists')
				assert(fs.statSync(filepath).size > 0, type + ' file is not empty')

				var DETECTABLE = ['ttf', 'woff', 'woff2', 'eot']
				if (DETECTABLE.indexOf(type) !== -1) {
					var chunk = readChunk.sync(filepath, 0, 4100)
					var filetype = getFileType(chunk)
					assert.equal(type, filetype && filetype.ext, type + ' filetype is correct')
				}
			})

			var cssFile = path.join(DEST, FONT_NAME + '.css')
			assert(fs.existsSync(cssFile), 'CSS file exists')
			assert(fs.statSync(cssFile).size > 0, 'CSS file is not empty')

			var htmlFile = path.join(DEST, FONT_NAME + '.html')
			assert(!fs.existsSync(htmlFile), 'HTML file does not exists by default')

			done(null)
		})
	})

	it('returns a promise that resolves with fonts and generateCss()', function() {
		return webfontsGenerator(OPTIONS).then(function(result) {
			assert(result.svg)
			assert(result.ttf)
			assert.equal(typeof result.generateCss, 'function')
			var css = result.generateCss()
			assert.equal(typeof css, 'string')
		})
	})

	it('returns object with fonts and function generateCss()', function(done) {
		webfontsGenerator(OPTIONS, function(err, result) {
			if (err) return done(err)
			assert(result.svg)
			assert(result.ttf)

			assert.equal(typeof result.generateCss, 'function')
			var css = result.generateCss()
			assert.equal(typeof css, 'string')
			done()
		})
	})

	it('function generateCss can change urls', function(done) {
		webfontsGenerator(OPTIONS, function(err, result) {
			if (err) return done(err)
			var urls = {svg: 'AAA', ttf: 'BBB', woff: 'CCC', eot: 'DDD'}
			var css = result.generateCss(urls)
			assert(css.indexOf('AAA') !== -1)
			done()
		})
	})

	it('gives error when "dest" is undefined', function(done) {
		var options = extend({}, OPTIONS, {dest: undefined})
		webfontsGenerator(options, function(err) {
			assert(err !== undefined)
			done()
		})
	})

	it('gives error when "files" is undefined', function(done) {
		var options = extend({}, OPTIONS, {files: undefined})
		webfontsGenerator(options, function(err) {
			assert(err !== undefined)
			done()
		})
	})

	it('uses codepoints and startCodepoint', function(done) {
		var START_CODEPOINT = 0x40
		var CODEPOINTS = {
			close: 0xFF
		}
		var options = extend({}, OPTIONS, {
			codepoints: CODEPOINTS,
			startCodepoint: START_CODEPOINT
		})
		webfontsGenerator(options, function(err) {
			if (err) return done(err)

			var svg = fs.readFileSync(path.join(DEST, FONT_NAME + '.svg'), 'utf8')

			function codepointInSvg(cp) {
				return svg.indexOf(cp.toString(16).toUpperCase()) !== -1
			}

			assert(codepointInSvg(START_CODEPOINT), 'startCodepoint used')
			assert(codepointInSvg(START_CODEPOINT + 1), 'startCodepoint incremented')
			assert(codepointInSvg(CODEPOINTS.close), 'codepoints used')

			done()
		})
	})

	it('generates html file when options.html is true', function(done) {
		var options = extend({}, OPTIONS, {html: true})
		webfontsGenerator(options, function(err) {
			if (err) return done(err)

			var htmlFile = path.join(DEST, FONT_NAME + '.html')
			assert(fs.existsSync(htmlFile), 'HTML file exists')
			assert(fs.statSync(htmlFile).size > 0, 'HTML file is not empty')

			var html = fs.readFileSync(htmlFile, 'utf8')
			assert(html.indexOf('@font-face') !== -1, 'HTML embeds font-face styles')
			assert(html.indexOf(FONT_NAME + '.woff') !== -1, 'HTML references generated fonts')

			done(null)
		})
	})

	describe('custom templates', function() {
		var TEMPLATE = path.join(__dirname, 'customTemplate.hbs')
		var TEMPLATE_OPTIONS = {
			option: 'TEST'
		}
		var RENDERED_TEMPLATE = 'custom template ' + TEMPLATE_OPTIONS.option + '\n'

		it('uses custom css template', function(done) {
			var options = extend({}, OPTIONS, {
				cssTemplate: TEMPLATE,
				templateOptions: TEMPLATE_OPTIONS
			})
			webfontsGenerator(options, function(err) {
				if (err) return done(err)
				var cssFile = fs.readFileSync(path.join(DEST, FONT_NAME + '.css'), 'utf8')
				assert.equal(cssFile, RENDERED_TEMPLATE)
				done(null)
			})
		})

		it('uses custom html template', function(done) {
			var options = extend({}, OPTIONS, {
				html: true,
				htmlTemplate: TEMPLATE,
				templateOptions: TEMPLATE_OPTIONS
			})
			webfontsGenerator(options, function(err) {
				if (err) return done(err)
				var htmlFile = fs.readFileSync(path.join(DEST, FONT_NAME + '.html'), 'utf8')
				assert.equal(htmlFile, RENDERED_TEMPLATE)
				done(null)
			})
		})
	})

	describe('scss template', function() {
		var TEST_SCSS_SINGLE = path.join(__dirname, 'scss', 'singleFont.scss')
		var TEST_SCSS_MULTIPLE = path.join(__dirname, 'scss', 'multipleFonts.scss')

		it('creates mixins that can be used to create icons styles', function(done) {
			var DEST_CSS = path.join(DEST, FONT_NAME + '.scss')
			var options = extend({}, OPTIONS, {
				cssTemplate: webfontsGenerator.templates.scss,
				cssDest: DEST_CSS
			})
			webfontsGenerator(options, function(err) {
				if (err) return done(err)
				try {
					var rendered = sass.renderSync({
						file: TEST_SCSS_SINGLE,
						silenceDeprecations: ['legacy-js-api', 'import', 'global-builtin', 'color-functions']
					})
					var css = rendered.css.toString()
					assert(css.indexOf(FONT_NAME) !== -1)
					done(null)
				} catch (sassErr) {
					done(sassErr)
				}
			})
		})

		it('multiple scss mixins can be used together', function() {
			var FONT_NAME_2 = FONT_NAME + '2'
			var DEST_CSS = path.join(DEST, FONT_NAME + '.scss')
			var DEST_CSS_2 = path.join(DEST, FONT_NAME_2 + '.scss')

			var options1 = extend({}, OPTIONS, {
				cssTemplate: webfontsGenerator.templates.scss,
				cssDest: DEST_CSS,
				files: [path.join(SRC, 'close.svg')]
			})
			var options2 = extend({}, OPTIONS, {
				fontName: FONT_NAME_2,
				cssTemplate: webfontsGenerator.templates.scss,
				cssDest: DEST_CSS_2,
				files: [path.join(SRC, 'back.svg')]
			})

			return Promise.all([
				webfontsGenerator(options1),
				webfontsGenerator(options2)
			]).then(function() {
				var rendered = sass.renderSync({
					file: TEST_SCSS_MULTIPLE,
					silenceDeprecations: ['legacy-js-api', 'import', 'global-builtin', 'color-functions']
				})
				var css = rendered.css.toString()
				assert(css.indexOf(FONT_NAME) !== -1)
				assert(css.indexOf(FONT_NAME_2) !== -1)
			})
		})
	})
})
