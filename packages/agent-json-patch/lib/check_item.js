'use strict';

// MODULES //

var formatPointer = require( './engine.js' ).formatPointer;
var AgentPatchError = require( './agent_patch_error.js' );
var isObject = require( './is_object.js' );
var isId = require( './is_id.js' );


// MAIN //

/**
* Checks that the ID inside an item is the same as the ID in its path.
*
* @private
* @param {*} item - new item
* @param {Array<string>} tokens - path tokens of the item, which end with its ID
* @param {string} field - field which has the ID
* @param {(Object|undefined)} current - stored item with this ID, or `undefined` if the item is new
* @throws {AgentPatchError} item must be an object with the ID from its path
* @throws {AgentPatchError} ID must not change from a number to a string, or the other way around
*
* @example
* var item = {
*     'id': 'eggs'
* };
* checkItem( item, [ 'items', 'eggs' ], 'id', void 0 );
*/
function checkItem( item, tokens, field, current ) {
	var key = tokens[ tokens.length - 1 ];

	if ( !isObject( item ) || !isId( item[ field ] ) || String( item[ field ] ) !== key ) {
		throw new AgentPatchError( 'INVALID_ID', formatPointer( tokens ), 'the item must be an object, and its `' + field + '` field must have the same ID as its path' );
	}
	if ( current !== void 0 && item[ field ] !== current[ field ] ) {
		throw new AgentPatchError( 'INVALID_ID', formatPointer( tokens ), 'the ID in the `' + field + '` field must stay a ' + typeof current[ field ] );
	}
}


// EXPORTS //

module.exports = checkItem;
