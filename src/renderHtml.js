var fs = require('fs')
var path = require('path')
var handlebars = require('handlebars')

var renderCss = require('./renderCss')

handlebars.registerHelper('removePeriods', function(selector) {
	return selector.replace(/\./, '')
})

var renderHtml = function(options) {
	var source = fs.readFileSync(options.htmlTemplate, 'utf8')
	var template = handlebars.compile(source)

	var htmlFontsPath = path.relative(path.dirname(options.htmlDest), options.dest)
	// Styles embedded in the html file should use default CSS template and
	// have path to fonts that is relative to html file location.
	var htmlOptions = {}
	Object.keys(options).forEach(function(key) {
		htmlOptions[key] = options[key]
	})
	htmlOptions.cssFontsUrl = htmlFontsPath

	var styles = renderCss(htmlOptions)

	var ctx = {
		names: options.names,
		fontName: options.fontName,
		styles: styles
	}
	Object.keys(options.templateOptions || {}).forEach(function(key) {
		ctx[key] = options.templateOptions[key]
	})
	return template(ctx)
}

module.exports = renderHtml
