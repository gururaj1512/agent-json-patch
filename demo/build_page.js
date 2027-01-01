'use strict';

/*
    Puts the live page and every module it needs into one HTML file, so that it works without a server.
*/

// MODULES //

var createRequire = require( 'module' ).createRequire;
var path = require( 'path' );
var fs = require( 'fs' );


// VARIABLES //

var PAGE = path.join( path.dirname( require.resolve( './build_page.js' ) ), 'page' );

// The parts of `index.html` which the build replaces. They are normal tags, so that an editor can format the file:
var STYLE_TAG = '<link rel="stylesheet" href="style.css">';
var SCRIPT_TAG = '<script src="main.js"></script>';

// Matches the note which only makes sense in the template:
var RE_NOTE = /<p class="template">[\s\S]*?<\/p>\s*/;

// Matches each `require` call which is not in a comment:
var RE_REQUIRE = /^(?!\s*\*).*?require\( '([^']+)' \)/gm;

// A small `require` for the browser. The modules are functions, and run when they are first needed:
var LOADER = [
	'( function load( modules ) {',
	'\tvar cache = {};',
	'\tfunction run( id ) {',
	'\t\tif ( !cache[ id ] ) {',
	'\t\t\tcache[ id ] = { exports: {} };',
	'\t\t\tmodules[ id ][ 0 ]( cache[ id ], cache[ id ].exports, function require( name ) {',
	'\t\t\t\treturn run( modules[ id ][ 1 ][ name ] );',
	'\t\t\t} );',
	'\t\t}',
	'\t\treturn cache[ id ].exports;',
	'\t}',
	'\trun( 0 );',
	'} )( [\n'
].join( '\n' );


// FUNCTIONS //

/**
* Joins a file and everything it requires into one script.
*
* @private
* @param {string} entry - file
* @returns {string} script
*/
function bundle( entry ) {
	var modules = [];
	var files = [ entry ];
	var i;

	// The list grows while it is read:
	for ( i = 0; i < files.length; i++ ) {
		modules.push( wrap( files[ i ] ) );
	}
	return LOADER + modules.join( ',\n' ) + '\n] );\n';

	function wrap( file ) {
		var names = {};
		var code = fs.readFileSync( file, 'utf8' );

		if ( file.endsWith( '.json' ) ) {
			code = 'module.exports = ' + JSON.stringify( JSON.parse( code ) ) + ';';
		} else {
			Array.from( code.matchAll( RE_REQUIRE ) ).forEach( addFile );
		}
		return '[ function( module, exports, require ) {\n' + code + '\n}, ' + JSON.stringify( names ) + ' ]';

		function addFile( match ) {
			var found = createRequire( file ).resolve( match[ 1 ] );

			if ( !files.includes( found ) ) {
				files.push( found );
			}
			names[ match[ 1 ] ] = files.indexOf( found );
		}
	}
}

/**
* Reads a file of the page.
*
* @private
* @param {string} name - file name
* @returns {string} contents
*/
function read( name ) {
	return fs.readFileSync( path.join( PAGE, name ), 'utf8' );
}

/**
* Replaces a tag.
*
* @private
* @param {string} html - HTML
* @param {string} tag - tag to replace
* @param {string} str - new HTML
* @throws {Error} must have the tag, as the page would have no styles or no script without it
* @returns {string} HTML
*/
function replaceTag( html, tag, str ) {
	if ( !html.includes( tag ) ) {
		throw new Error( '`demo/page/index.html` must have `' + tag + '`' );
	}
	return html.split( tag ).join( str );
}


// MAIN //

/**
* Builds the page.
*
* @returns {string} HTML
*/
function buildPage() {
	var script;
	var html;

	// A `</script>` in the code would end the script too early:
	script = bundle( path.join( PAGE, 'main.js' ) ).replace( /<\/script/gi, '<\\/script' );

	html = read( 'index.html' ).replace( RE_NOTE, '' );
	html = replaceTag( html, STYLE_TAG, '<style>\n' + read( 'style.css' ) + '</style>' );
	return replaceTag( html, SCRIPT_TAG, '<script>\n' + script + '</script>' );
}


// EXPORTS //

module.exports = buildPage;
