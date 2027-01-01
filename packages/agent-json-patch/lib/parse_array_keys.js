'use strict';

// MODULES //

var isForbiddenKey = require( './is_forbidden_key.js' );
var parsePattern = require( './parse_pattern.js' );
var isObject = require( './is_object.js' );


// FUNCTIONS //

/**
* Tests if two patterns can match the same list.
*
* @private
* @param {Array<string>} a - first pattern
* @param {Array<string>} b - second pattern
* @returns {boolean} boolean indicating if both can match the same list
*
* @example
* var bool = canOverlap( [ 'orders', '*' ], [ 'orders', 'o1' ] );
* // returns true
*
* bool = canOverlap( [ 'orders', '*' ], [ 'orders' ] );
* // returns false
*/
function canOverlap( a, b ) {
	var i;

	if ( a.length !== b.length ) {
		return false;
	}

	for ( i = 0; i < a.length; i++ ) {
		if ( a[ i ] !== b[ i ] && a[ i ] !== '*' && b[ i ] !== '*' ) {
			return false;
		}
	}
	return true;
}


// MAIN //

/**
* Checks the `arrayKeys` option, and splits its paths into tokens.
*
* @private
* @param {Object} arrayKeys - path of each list, mapped to the name of its ID field
* @throws {TypeError} must provide an object
* @throws {Error} each path must be a valid pattern without `**`
* @throws {TypeError} each ID field must be a string
* @throws {Error} an ID field must not be a forbidden key
* @throws {Error} paths which can match the same list must have the same ID field
* @returns {Array<Object>} tokens (`pattern`) and ID field (`field`) of each list
*
* @example
* var lists = parseArrayKeys({
*     '/cart/items': 'id'
* });
* // returns [ { 'pattern': [ 'cart', 'items' ], 'field': 'id' } ]
*/
function parseArrayKeys( arrayKeys ) {
	var pattern;
	var paths;
	var field;
	var out;
	var i;
	var j;

	if ( !isObject( arrayKeys ) ) {
		throw new TypeError( 'invalid option. `arrayKeys` must be an object.' );
	}
	paths = Object.keys( arrayKeys );
	out = [];

	for ( i = 0; i < paths.length; i++ ) {
		pattern = parsePattern( paths[ i ] );
		field = arrayKeys[ paths[ i ] ];

		if ( pattern.includes( '**' ) ) {
			throw new Error( 'invalid option. Path in `arrayKeys` must not contain `**`. Path: `' + paths[ i ] + '`.' );
		}
		if ( typeof field !== 'string' ) {
			throw new TypeError( 'invalid option. ID field in `arrayKeys` must be a string. Path: `' + paths[ i ] + '`.' );
		}
		if ( isForbiddenKey( field ) ) {
			throw new Error( 'invalid option. ID field in `arrayKeys` must not be `__proto__`, `constructor` or `prototype`. Path: `' + paths[ i ] + '`.' );
		}

		// Compare with the paths before this one:
		for ( j = 0; j < i; j++ ) {
			if ( out[ j ].field !== field && canOverlap( out[ j ].pattern, pattern ) ) {
				throw new Error( 'invalid option. Two paths in `arrayKeys` can match the same list, but have different ID fields. Paths: `' + paths[ j ] + '` and `' + paths[ i ] + '`.' );
			}
		}
		out.push({
			'pattern': pattern,
			'field': field
		});
	}
	return out;
}


// EXPORTS //

module.exports = parseArrayKeys;
