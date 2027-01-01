'use strict';

// MODULES //

var findKeyField = require( './find_key_field.js' );
var resolvePath = require( './resolve_path.js' );
var getChild = require( './get_child.js' );
var getIds = require( './get_ids.js' );


// MAIN //

/**
* Finds the place in the state which a path from the model refers to.
*
* ## Notes
*
* -   The result has these fields:
*
*     -   `tokens`: path tokens with positions. A new item has `-`, the end of the list.
*     -   `parent`: object or array which holds the value
*     -   `field`: ID field if the value is an item of an ID-based list, otherwise `null`
*     -   `value`: stored value, or `undefined` if there is none
*
* @private
* @param {*} state - state, with lists as arrays
* @param {Array<string>} tokens - path tokens, with IDs
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @throws {AgentPatchError} each item above the value must exist
* @throws {AgentPatchError} every item of a list on the path must have a valid and unique ID
* @returns {Object} place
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
* var place = locate( state, [ 'items', 'eggs' ], lists );
*
* var path = place.tokens;
* // returns [ 'items', '0' ]
*/
function locate( state, tokens, lists ) {
	var parentTokens;
	var resolved;
	var parent;
	var index;
	var field;
	var key;
	var i;

	if ( tokens.length === 0 ) {
		return {
			'tokens': [],
			'parent': void 0,
			'field': null,
			'value': state
		};
	}
	parentTokens = tokens.slice( 0, -1 );
	resolved = resolvePath( state, parentTokens, lists );
	parent = state;

	for ( i = 0; i < resolved.length; i++ ) {
		parent = getChild( parent, resolved[ i ] );
	}
	key = tokens[ tokens.length - 1 ];
	field = ( Array.isArray( parent ) ) ? findKeyField( parentTokens, lists ) : null;

	if ( field !== null ) {
		index = getIds( parent, field, parentTokens ).indexOf( key );
		key = ( index === -1 ) ? '-' : String( index );
	}
	return {
		'tokens': resolved.concat( key ),
		'parent': parent,
		'field': field,
		'value': getChild( parent, key )
	};
}


// EXPORTS //

module.exports = locate;
