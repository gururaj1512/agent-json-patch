'use strict';

// MODULES //

var matchesPattern = require( './matches_pattern.js' );


// MAIN //

/**
* Finds the name of the field which holds the ID of each item in a list.
*
* ## Notes
*
* -   Compares only the path with the patterns. It does not read the state, so it returns a field even if the list does not exist.
* -   The path must be the list itself. The path of an item, or of a field inside an item, returns `null`.
* -   `null` is not an error. It means that `arrayKeys` does not name the path, so an array there uses positions.
* -   If several patterns match, they all have the same field, as `parseArrayKeys` checks this.
*
* @private
* @param {Array<string>} tokens - path tokens
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @param {Array<string>} lists[].pattern - tokens of the path of the list
* @param {string} lists[].field - name of the ID field
* @returns {(string|null)} name of the ID field, or `null` if the path is not an ID-based list
*
* @example
* // The items of any order have their ID in `sku`:
* var lists = [
*     {
*         'pattern': [ 'orders', '*', 'items' ],
*         'field': 'sku'
*     }
* ];
*
* // The items of order `o1`:
* var field = findKeyField( [ 'orders', 'o1', 'items' ], lists );
* // returns 'sku'
*
* // One of these items:
* field = findKeyField( [ 'orders', 'o1', 'items', 'milk' ], lists );
* // returns null
*
* // A list which is not in `lists`:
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
