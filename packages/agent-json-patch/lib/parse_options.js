'use strict';

// MODULES //

var parseArrayKeys = require( './parse_array_keys.js' );
var parsePattern = require( './parse_pattern.js' );
var isObject = require( './is_object.js' );


// FUNCTIONS //

/**
* Checks a list of path patterns, and splits each one into tokens.
*
* @private
* @param {Array<string>} patterns - path patterns
* @param {string} name - name of the option, for the error
* @throws {TypeError} must provide an array
* @throws {Error} each path must be a valid pattern
* @returns {Array<Array<string>>} tokens of each pattern
*
* @example
* var patterns = parsePatterns( [ '/title', '/cart/**' ], 'read' );
* // returns [ [ 'title' ], [ 'cart', '**' ] ]
*/
function parsePatterns( patterns, name ) {
	var out;
	var i;

	if ( !Array.isArray( patterns ) ) {
		throw new TypeError( 'invalid option. `' + name + '` must be an array of paths.' );
	}
	out = [];

	for ( i = 0; i < patterns.length; i++ ) {
		out.push( parsePattern( patterns[ i ] ) );
	}
	return out;
}


// MAIN //

/**
* Checks the options which `createView` and `safeApply` share, and prepares them.
*
* ## Notes
*
* -   An option which is missing allows nothing.
*
* @private
* @param {Object} options - options
* @param {Array<string>} [options.read=[]] - paths the model may read
* @param {Array<string>} [options.write=[]] - paths the model may change
* @param {Object} [options.arrayKeys={}] - path of each ID-based list, mapped to the name of its ID field
* @throws {TypeError} options argument must be an object
* @throws {TypeError} must provide valid options
* @throws {Error} each path must be a valid pattern
* @returns {Object} tokens of the patterns (`read` and `write`), and the ID-based lists (`lists`)
*
* @example
* var options = {
*     'read': [ '/cart/**' ]
* };
* var out = parseOptions( options );
*
* var read = out.read;
* // returns [ [ 'cart', '**' ] ]
*
* var write = out.write;
* // returns []
*/
function parseOptions( options ) {
	if ( !isObject( options ) ) {
		throw new TypeError( 'invalid argument. Options argument must be an object.' );
	}
	return {
		'read': ( options.read === void 0 ) ? [] : parsePatterns( options.read, 'read' ),
		'write': ( options.write === void 0 ) ? [] : parsePatterns( options.write, 'write' ),
		'lists': ( options.arrayKeys === void 0 ) ? [] : parseArrayKeys( options.arrayKeys )
	};
}


// EXPORTS //

module.exports = parseOptions;
