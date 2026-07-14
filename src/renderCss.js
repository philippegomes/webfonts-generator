var fs = require('fs')
var crypto = require('crypto')
var handlebars = require('handlebars')
var urlJoin = require('url-join')

/** Calculates hash based on options and source SVG files */
var calcHash = function(options) {
	var hash = crypto.createHash('md5')
	options.files.forEach(function(file) {
		hash.update(fs.readFileSync(file, 'utf8'))
	})
	hash.update(JSON.stringify({
		fontName: options.fontName,
		types: options.types,
		codepoints: options.codepoints,
		startCodepoint: options.startCodepoint,
		normalize: options.normalize,
		fontHeight: options.fontHeight,
		descent: options.descent,
		round: options.round,
		formatOptions: options.formatOptions
	}))
	return hash.digest('hex')
}

var makeUrls = function(options) {
	var hash = calcHash(options)
	var baseUrl = options.cssFontsUrl && options.cssFontsUrl.replace(/\\/g, '/')
	var urls = {}
	options.types.forEach(function(type) {
		var fontName = options.fontName + '.' + type + '?' + hash
		urls[type] = baseUrl ? urlJoin(baseUrl, fontName) : fontName
	})
	return urls
}

var makeSrc = function(options, urls) {
	var templates = {
		eot: function(ctx) {
			return 'url("' + ctx.url + '?#iefix") format("embedded-opentype")'
		},
		woff2: function(ctx) {
			return 'url("' + ctx.url + '") format("woff2")'
		},
		woff: function(ctx) {
			return 'url("' + ctx.url + '") format("woff")'
		},
		ttf: function(ctx) {
			return 'url("' + ctx.url + '") format("truetype")'
		},
		svg: function(ctx) {
			return 'url("' + ctx.url + '#' + ctx.fontName + '") format("svg")'
		}
	}

	// Order used types according to 'options.order'.
	var orderedTypes = options.order.filter(function(type) {
		return options.types.indexOf(type) !== -1
	})

	return orderedTypes.map(function(type) {
		return templates[type]({
			url: urls[type],
			fontName: options.fontName
		})
	}).join(',\n')
}

var makeCtx = function(options, urls) {
	// Transform codepoints to hex strings
	var codepoints = {}
	Object.keys(options.codepoints).forEach(function(name) {
		codepoints[name] = options.codepoints[name].toString(16)
	})

	var ctx = {
		fontName: options.fontName,
		src: makeSrc(options, urls),
		codepoints: codepoints
	}
	Object.keys(options.templateOptions || {}).forEach(function(key) {
		ctx[key] = options.templateOptions[key]
	})
	return ctx
}

var renderCss = function(options, urls) {
	if (typeof urls === 'undefined') urls = makeUrls(options)
	var ctx = makeCtx(options, urls)
	var source = fs.readFileSync(options.cssTemplate, 'utf8')
	var template = handlebars.compile(source)
	return template(ctx)
}

module.exports = renderCss
