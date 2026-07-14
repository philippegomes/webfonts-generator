var fs = require('fs')
var path = require('path')

var webfontsGenerator = require('../src/index')

var SRC = path.join(__dirname, 'src')
var FILES = fs.readdirSync(SRC).map(function(file) {
	return path.join(SRC, file)
})
var OPTIONS = {
	dest: path.join(__dirname, '..', 'temp'),
	files: FILES,
	fontName: 'fontName',
	types: ['svg', 'ttf', 'woff', 'woff2', 'eot'],
	html: true
}

webfontsGenerator(OPTIONS)
	.then(function() {
		console.log('Done!')
	})
	.catch(function(error) {
		console.log('Fail!', error)
		process.exitCode = 1
	})
