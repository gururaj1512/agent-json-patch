'use strict';

// MODULES //

var isForbiddenKey = require( './is_forbidden_key.js' );
var parsePattern = require( './parse_pattern.js' );
var isObject = require( './is_object.js' );


// FUNCTIONS //

/**
* Tests if two patterns can match the same list.
*
* ## Notes
*
* -   Patterns match if they have the same length, and every segment is equal or is `*` in at least one of them.
* -   Only `*` is a wildcard here, as `arrayKeys` does not allow `**`.
*
* @private
* @param {Array<string>} a - tokens of the first pattern
* @param {Array<string>} b - tokens of the second pattern
* @returns {boolean} boolean indicating if both can match the same list
*
* @example
* // Both match `/orders/o1`:
* var bool = canOverlap( [ 'orders', '*' ], [ 'orders', 'o1' ] );
* // returns true
*
* @example
* // Both match `/a/b`:
* var bool = canOverlap( [ 'a', '*' ], [ '*', 'b' ] );
* // returns true
*
* @example
* // The patterns have different lengths:
* var bool = canOverlap( [ 'orders', '*' ], [ 'orders' ] );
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
* ## Notes
*
* -   `arrayKeys` maps the path of a list to the field which holds the unique ID of each item. For example, `'/cart/items': 'id'` means that each item of that list has its ID in its `id` field.
* -   Two paths which can match the same list must name the same ID field. This is checked here, and not when a list is found, so that the developer sees the mistake on the first call.
* -   Does not read the state, so the lists do not have to exist.
* -   Does not change the option.
*
* @private
* @param {Object} arrayKeys - path of each list, mapped to the name of its ID field
* @throws {TypeError} must provide an object
* @throws {Error} each path must be empty or start with `/`, and each `~` must be followed by `0` or `1`
* @throws {Error} a path must not contain `**`
* @throws {Error} a path must not contain `__proto__`, `constructor` or `prototype`
* @throws {TypeError} each ID field must be a string
* @throws {Error} an ID field must not be `__proto__`, `constructor` or `prototype`
* @throws {Error} paths which can match the same list must have the same ID field
* @returns {Array<Object>} one object for each path, in the same order, with the tokens of the path (`pattern`) and the name of the ID field (`field`)
*
* @example
* var lists = parseArrayKeys({
*     '/cart/items': 'id'
* });
* // returns [ { 'pattern': [ 'cart', 'items' ], 'field': 'id' } ]
*
* @example
* // Without ID-based lists:
* var lists = parseArrayKeys( {} );
* // returns []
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
