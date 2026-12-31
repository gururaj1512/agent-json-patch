'use strict';

/**
* Apply a JSON Patch completely or not at all.
*
* @module atomic-json-patch
*
* @example
* var apply = require( 'atomic-json-patch' ).apply;
*
* var patch = [
*     {
*         'op': 'remove',
*         'path': '/0'
*     }
* ];
* var result = apply( [ 'a', 'b' ], patch );
*
* var document = result.document;
* // returns [ 'b' ]
*
* @example
* var getValue = require( 'atomic-json-patch' ).getValue;
*
* var value = getValue( [ 'a', 'b' ], '/1' );
* // returns 'b'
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
var getValue = require( './get_value.js' );
var apply = require( './apply.js' );


// EXPORTS //

// Must stay an object literal, as otherwise named imports do not work:
module.exports = {
	'apply': apply,
	'formatPointer': formatPointer,
	'getValue': getValue,
	'parsePointer': parsePointer
};
