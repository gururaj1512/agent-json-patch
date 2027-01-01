'use strict';

// MODULES //

var findKeyField = require( './find_key_field.js' );
var getChild = require( './get_child.js' );


// MAIN //

/**
* Replaces each position of an item in a path with its ID.
*
* ## Notes
*
* -   Reverses `resolvePath`.
* -   Keeps a token as it is if there is no such item, as the path comes from the code of the developer.
*
* @private
* @param {*} state - state, with lists as arrays
* @param {Array<string>} tokens - path tokens, with positions
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @returns {Array<string>} path tokens, with IDs
*
* @example
* var state = {
*     'items': [
*         {
*             'id': 'eggs'
*         }
*     ]
* };
* var lists = [
*     {
*         'pattern': [ 'items' ],
*         'field': 'id'
*     }
* ];
*
* var tokens = toModelPath( state, [ 'items', '0', 'qty' ], lists );
* // returns [ 'items', 'eggs', 'qty' ]
*/
function toModelPath( state, tokens, lists ) {
	var parent;
	var field;
	var value;
	var out;
	var i;

	value = state;
	out = [];

	for ( i = 0; i < tokens.length; i++ ) {
		parent = value;
		value = getChild( parent, tokens[ i ] );

		// The patterns in `lists` use IDs, so compare them with the new tokens:
		field = ( Array.isArray( parent ) ) ? findKeyField( out, lists ) : null;
		out.push( ( field === null || value === void 0 ) ? tokens[ i ] : String( value[ field ] ) );
	}
	return out;
}


// EXPORTS //

module.exports = toModelPath;
