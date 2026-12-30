'use strict';

/**
* Apply a JSON Patch completely or not at all.
*
* @module atomic-json-patch
*
* @example
* var parsePointer = require( 'atomic-json-patch' ).parsePointer;
*
* var tokens = parsePointer( '/a~1b/0' );
* // returns [ 'a/b', '0' ]
*
* @example
* var formatPointer = require( 'atomic-json-patch' ).formatPointer;
*
* var pointer = formatPointer( [ 'a/b', '0' ] );
* // returns '/a~1b/0'
*/

// MODULES //

var formatPointer = require( './format_pointer.js' );
var parsePointer = require( './parse_pointer.js' );


// EXPORTS //

// Must stay an object literal, as otherwise named imports do not work:
module.exports = {
	'formatPointer': formatPointer,
	'parsePointer': parsePointer
};
