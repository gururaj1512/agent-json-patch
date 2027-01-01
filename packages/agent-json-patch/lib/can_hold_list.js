'use strict';

// MODULES //

var hasPatternBelow = require( './has_pattern_below.js' );
var findKeyField = require( './find_key_field.js' );


// MAIN //

/**
* Tests if a path can be, or contain, an ID-based list.
*
* @private
* @param {Array<string>} tokens - path tokens
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @returns {boolean} boolean indicating if a path can hold an ID-based list
*
* @example
* var lists = [
*     {
*         'pattern': [ 'cart', 'items' ],
*         'field': 'id'
*     }
* ];
*
* var bool = canHoldList( [ 'cart' ], lists );
* // returns true
*
* bool = canHoldList( [ 'cart', 'items', 'eggs' ], lists );
* // returns false
*/
function canHoldList( tokens, lists ) {
	var patterns;
	var i;

	patterns = [];

	for ( i = 0; i < lists.length; i++ ) {
		patterns.push( lists[ i ].pattern );
	}
	return findKeyField( tokens, lists ) !== null || hasPatternBelow( tokens, patterns );
}


// EXPORTS //

module.exports = canHoldList;
