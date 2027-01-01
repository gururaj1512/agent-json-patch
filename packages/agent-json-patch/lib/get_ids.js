'use strict';

// MODULES //

var formatPointer = require( './engine.js' ).formatPointer;
var AgentPatchError = require( './agent_patch_error.js' );
var isObject = require( './is_object.js' );
var isId = require( './is_id.js' );


// MAIN //

/**
* Returns the ID of every item in a list, as text.
*
* ## Notes
*
* -   IDs are compared as text, so `10` and `'10'` in one list are duplicates.
*
* @private
* @param {Array} list - list
* @param {string} field - name of the ID field
* @param {Array<string>} tokens - path tokens of the list, for the error
* @throws {AgentPatchError} every item must have a valid ID
* @throws {AgentPatchError} every ID must be unique
* @returns {Array<string>} IDs, in the order of the items
*
* @example
* var list = [
*     {
*         'id': 'milk'
*     },
*     {
*         'id': 10
*     }
* ];
*
* var ids = getIds( list, 'id', [ 'cart', 'items' ] );
* // returns [ 'milk', '10' ]
*/
function getIds( list, field, tokens ) {
	var item;
	var ids;
	var id;
	var i;

	// A set finds duplicates quickly, and keeps the order:
	ids = new Set();

	for ( i = 0; i < list.length; i++ ) {
		item = list[ i ];

		if ( !isObject( item ) || !Object.hasOwn( item, field ) || !isId( item[ field ] ) ) {
			throw new AgentPatchError( 'INVALID_ID', formatPointer( tokens ), 'item at position ' + i + ' has no valid ID in its `' + field + '` field' );
		}
		id = String( item[ field ] );

		if ( ids.has( id ) ) {
			throw new AgentPatchError( 'INVALID_ID', formatPointer( tokens ), 'item at position ' + i + ' has the same ID in its `' + field + '` field as another item' );
		}
		ids.add( id );
	}
	return Array.from( ids );
}


// EXPORTS //

module.exports = getIds;
