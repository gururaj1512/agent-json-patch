'use strict';

// MODULES //

var matchesPattern = require( './matches_pattern.js' );


// MAIN //

/**
* Finds the name of the field which holds the ID of each item in a list.
*
* ## Notes
*
* -   Compares only the path with the patterns, and does not read the state.
*
* @private
* @param {Array<string>} tokens - path tokens of the list
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @returns {(string|null)} field name, or `null` if the path is not an ID-based list
*
* @example
* var lists = [
*     {
*         'pattern': [ 'orders', '*', 'items' ],
*         'field': 'sku'
*     }
* ];
*
* var field = findKeyField( [ 'orders', 'o1', 'items' ], lists );
* // returns 'sku'
*
* field = findKeyField( [ 'tags' ], lists );
* // returns null
*/
function findKeyField( tokens, lists ) {
	var i;

	for ( i = 0; i < lists.length; i++ ) {
		// A longer path also matches, but it refers to something inside the list:
		if ( tokens.length === lists[ i ].pattern.length && matchesPattern( tokens, lists[ i ].pattern ) ) {
			return lists[ i ].field;
		}
	}
	return null;
}


// EXPORTS //

module.exports = findKeyField;
