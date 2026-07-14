var fs = require('fs')

var svgicons2svgfont = require('svgicons2svgfont')
var svg2ttf = require('svg2ttf')
var ttf2woff = require('ttf2woff')
var ttf2eot = require('ttf2eot')
var wawoff2 = require('wawoff2')

function pick(object, keys) {
	var result = {}
	keys.forEach(function(key) {
		if (object[key] !== undefined) result[key] = object[key]
	})
	return result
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

function toBuffer(data) {
	if (Buffer.isBuffer(data)) return data
	if (data instanceof Uint8Array) return Buffer.from(data.buffer, data.byteOffset, data.byteLength)
	if (data && data.buffer) return Buffer.from(data.buffer)
	return Buffer.from(data)
}

/**
 * Generators for files of different font types.
 *
 * Generators have following properties:
 * [deps] {array.<string>} Names of font types that will be generated before current
 *		and passed to generator function.
 * fn {function(options, ...depsFonts, done)} Generator function with following arguments:
 *	 options {object} Options passed to 'generateFonts' function.
 *	 ...depsFonts Fonts listed in deps.
 *	 done {function(err, font)} Callback that takes error or null and generated font.
 */
var generators = {
	svg: {
		fn: function(options, done) {
			var font = Buffer.alloc(0)
			var svgOptions = pick(options,
				['fontName', 'fontHeight', 'descent', 'normalize', 'round']
			)

			if (options.formatOptions.svg) {
				svgOptions = assign(svgOptions, options.formatOptions.svg)
			}

			svgOptions.log = function() {}

			var fontStream = new svgicons2svgfont(svgOptions)
				.on('data', function(data) {
					font = Buffer.concat([font, data])
				})
				.on('end', function() {
					done(null, font.toString())
				})
				.on('error', done)

			options.files.forEach(function(file, idx) {
				var glyph = fs.createReadStream(file)
				var name = options.names[idx]
				var unicode = String.fromCharCode(options.codepoints[name])
				var ligature = ''
				for (var i = 0; i < name.length; i++) {
					ligature += String.fromCharCode(name.charCodeAt(i))
				}
				glyph.metadata = {
					name: name,
					unicode: [unicode, ligature]
				}
				fontStream.write(glyph)
			})

			fontStream.end()
		}
	},

	ttf: {
		deps: ['svg'],
		fn: function(options, svgFont, done) {
			try {
				var font = svg2ttf(svgFont, options.formatOptions.ttf)
				done(null, toBuffer(font.buffer))
			} catch (err) {
				done(err)
			}
		}
	},

	woff: {
		deps: ['ttf'],
		fn: function(options, ttfFont, done) {
			try {
				var font = ttf2woff(new Uint8Array(ttfFont), options.formatOptions.woff)
				done(null, toBuffer(font))
			} catch (err) {
				done(err)
			}
		}
	},

	woff2: {
		deps: ['ttf'],
		fn: function(options, ttfFont, done) {
			wawoff2.compress(new Uint8Array(ttfFont))
				.then(function(font) {
					done(null, toBuffer(font))
				})
				.catch(done)
		}
	},

	eot: {
		deps: ['ttf'],
		fn: function(options, ttfFont, done) {
			try {
				var font = ttf2eot(new Uint8Array(ttfFont), options.formatOptions.eot)
				done(null, toBuffer(font))
			} catch (err) {
				done(err)
			}
		}
	}
}

function promisifyGenerator(fn, args) {
	return new Promise(function(resolve, reject) {
		fn.apply(null, args.concat(function(err, font) {
			if (err) reject(err)
			else resolve(font)
		}))
	})
}

/**
 * @returns Promise
 */
var generateFonts = function(options) {
	var genTasks = {}

	/**
	 * First, creates tasks for dependent font types.
	 * Then creates task for specified font type and chains it to dependencies promises.
	 * If some task already exists, it reuses it.
	 */
	var makeGenTask = function(type) {
		if (genTasks[type]) return genTasks[type]

		var gen = generators[type]
		if (!gen) {
			return Promise.reject(new Error('Unsupported font type: ' + type))
		}

		var deps = gen.deps || []
		var depsTasks = deps.map(makeGenTask)
		var task = Promise.all(depsTasks).then(function(depsFonts) {
			var args = [options].concat(depsFonts)
			return promisifyGenerator(gen.fn, args)
		})
		genTasks[type] = task
		return task
	}

	// Create all needed generate and write tasks.
	options.types.forEach(function(type) {
		makeGenTask(type)
	})

	var types = Object.keys(genTasks)
	return Promise.all(types.map(function(type) {
		return genTasks[type]
	})).then(function(results) {
		var fonts = {}
		types.forEach(function(type, index) {
			fonts[type] = results[index]
		})
		return fonts
	})
}

module.exports = generateFonts
