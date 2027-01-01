'use strict';

/*
    Writes the pictures of the README and the live page to the `docs` folder.
    Run it with `npm run demo:build`.
*/

// MODULES //

var path = require( 'path' );
var fs = require( 'fs' );
var drawProblem = require( './picture_problem.js' );
var drawResults = require( './charts.js' ).drawResults;
var drawTokens = require( './charts.js' ).drawTokens;
var drawFlow = require( './picture_flow.js' );
var buildPage = require( './build_page.js' );


// VARIABLES //

var DOCS = path.join( path.dirname( require.resolve( './../package.json' ) ), 'docs' );
var PICTURES = {
	'flow': drawFlow,
	'problem': drawProblem,
	'results': drawResults,
	'tokens': drawTokens
};


// MAIN //

/**
* Returns every file which depends on the code or on the results.
*
* @returns {Object} path of each file, mapped to its contents
*/
function build() {
	var files = {};

	Object.keys( PICTURES ).forEach( addPicture );
	files[ path.join( DOCS, 'index.html' ) ] = buildPage();
	return files;

	function addPicture( name ) {
		files[ path.join( DOCS, 'images', name + '-light.svg' ) ] = PICTURES[ name ]( 'light' );
		files[ path.join( DOCS, 'images', name + '-dark.svg' ) ] = PICTURES[ name ]( 'dark' );
	}
}

if ( require.main === module ) {
	fs.mkdirSync( path.join( DOCS, 'images' ), {
		'recursive': true
	});
	Object.entries( build() ).forEach( write );
}

/**
* Writes a file.
*
* @private
* @param {Array<string>} entry - path and contents
*/
function write( entry ) {
	fs.writeFileSync( entry[ 0 ], entry[ 1 ] );
}


// EXPORTS //

module.exports = build;
