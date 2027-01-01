'use strict';

// MODULES //

var parseArrayKeys = require( './parse_array_keys.js' );
var parsePattern = require( './parse_pattern.js' );
var isObject = require( './is_object.js' );


// VARIABLES //

var MAX_COPIED_VALUES = 10000;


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

/**
* Checks the limit for `copy`.
*
* @private
* @param {*} limit - limit
* @throws {TypeError} must provide a nonnegative integer
* @returns {NonNegativeInteger} limit
*
* @example
* var limit = parseLimit( 500 );
* // returns 500
*/
function parseLimit( limit ) {
	if ( !Number.isInteger( limit ) || limit < 0 ) {
		throw new TypeError( 'invalid option. `maxCopiedValues` must be a nonnegative integer.' );
	}
	return limit;
}


// MAIN //

/**
* Checks the options which `createView` and `safeApply` share, and prepares them.
*
* ## Notes
*
* -   A missing path option allows nothing.
*
* @private
* @param {Object} options - options
* @param {Array<string>} [options.read=[]] - paths the model may read
* @param {Array<string>} [options.write=[]] - paths the model may change
* @param {Object} [options.arrayKeys={}] - path of each ID-based list, mapped to the name of its ID field
* @param {NonNegativeInteger} [options.maxCopiedValues=10000] - number of JSON values which `copy` may add in one patch
* @throws {TypeError} options argument must be an object
* @throws {TypeError} must provide valid options
* @throws {Error} each path must be a valid pattern
* @returns {Object} tokens of the patterns (`read` and `write`), the ID-based lists (`lists`) and `maxCopiedValues`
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
		'lists': ( options.arrayKeys === void 0 ) ? [] : parseArrayKeys( options.arrayKeys ),
		'maxCopiedValues': ( options.maxCopiedValues === void 0 ) ? MAX_COPIED_VALUES : parseLimit( options.maxCopiedValues )
	};
}


// EXPORTS //

module.exports = parseOptions;
