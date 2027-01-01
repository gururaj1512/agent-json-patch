'use strict';

// MODULES //

var formatPointer = require( './engine.js' ).formatPointer;
var AgentPatchError = require( './agent_patch_error.js' );
var findKeyField = require( './find_key_field.js' );
var getIds = require( './get_ids.js' );


// FUNCTIONS //

/**
* Returns the value of a property or array position.
*
* @private
* @param {*} container - value to read from
* @param {string} token - property key or array position
* @returns {*} value, or `undefined` if there is none
*
* @example
* var value = getChild( [ 'a', 'b' ], '1' );
* // returns 'b'
*
* value = getChild( null, '0' );
* // returns undefined
*/
function getChild( container, token ) {
	if ( typeof container === 'object' && container !== null && Object.hasOwn( container, token ) ) {
		return container[ token ];
	}
}


// MAIN //

/**
* Replaces each item ID in a path with the current position of its item.
*
* ## Notes
*
* -   Resolve the path of each operation again, as an earlier operation can move items.
* -   Does not check other tokens, as the patch engine does this.
*
* @private
* @param {*} state - state, with lists as arrays
* @param {Array<string>} tokens - path tokens, with IDs
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @throws {AgentPatchError} an item with each ID must exist
* @throws {AgentPatchError} every item of a list on the path must have a valid and unique ID
* @returns {Array<string>} path tokens, with positions
*
* @example
* var state = {
*     'items': [
*         {
*             'id': 'milk'
*         },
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
* var tokens = resolvePath( state, [ 'items', 'eggs' ], lists );
* // returns [ 'items', '1' ]
*/
function resolvePath( state, tokens, lists ) {
	var index;
	var field;
	var value;
	var out;
	var i;

	value = state;
	out = [];

	for ( i = 0; i < tokens.length; i++ ) {
		// The patterns in `lists` use IDs, so compare them with the original tokens:
		field = findKeyField( tokens.slice( 0, i ), lists );

		if ( field === null || !Array.isArray( value ) ) {
			out.push( tokens[ i ] );
		} else {
			index = getIds( value, field, tokens.slice( 0, i ) ).indexOf( tokens[ i ] );

			if ( index === -1 ) {
				throw new AgentPatchError( 'NOT_FOUND', formatPointer( tokens ), 'no item has this ID' );
			}
			out.push( String( index ) );
		}
		value = getChild( value, out[ i ] );
	}
	return out;
}


// EXPORTS //

module.exports = resolvePath;
