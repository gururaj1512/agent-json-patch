'use strict';

// MODULES //

var formatPointer = require( './engine.js' ).formatPointer;
var AgentPatchError = require( './agent_patch_error.js' );
var findKeyField = require( './find_key_field.js' );
var canHoldList = require( './can_hold_list.js' );
var checkItem = require( './check_item.js' );
var isObject = require( './is_object.js' );
var getChild = require( './get_child.js' );
var getIds = require( './get_ids.js' );


// FUNCTIONS //

/**
* Converts an object with an ID as each key to an array.
*
* ## Notes
*
* -   Items which are already in the list keep their order, and new items go at the end.
*
* @private
* @param {Object} value - items by ID
* @param {Array<string>} tokens - path tokens of the list, with IDs
* @param {*} current - stored value at this path
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @throws {AgentPatchError} each key must be the ID of its item
* @returns {Array<Object>} items
*
* @example
* var items = {
*     'eggs': {
*         'id': 'eggs'
*     }
* };
* var lists = [
*     {
*         'pattern': [ 'items' ],
*         'field': 'id'
*     }
* ];
*
* var list = convertList( items, [ 'items' ], [], lists );
* // returns [ { 'id': 'eggs' } ]
*/
function convertList( value, tokens, current, lists ) {
	var stored;
	var field;
	var path;
	var keys;
	var out;
	var ids;
	var i;

	field = findKeyField( tokens, lists );
	stored = new Map();

	if ( Array.isArray( current ) ) {
		ids = getIds( current, field, tokens );

		for ( i = 0; i < ids.length; i++ ) {
			stored.set( ids[ i ], current[ i ] );
		}
	}

	// A set ignores a key which it already has, so stored items come first:
	keys = Array.from( new Set( Array.from( stored.keys() ).concat( Object.keys( value ) ) ) );
	out = [];

	for ( i = 0; i < keys.length; i++ ) {
		// An item which is only in the stored list was left out, so it is removed:
		if ( Object.hasOwn( value, keys[ i ] ) && value[ keys[ i ] ] !== void 0 ) {
			path = tokens.concat( keys[ i ] );
			checkItem( value[ keys[ i ] ], path, field, stored.get( keys[ i ] ) );
			out.push( fromView( value[ keys[ i ] ], path, stored.get( keys[ i ] ), lists ) );
		}
	}
	return out;
}


// MAIN //

/**
* Converts a value from the model to the form in the state, so that each ID-based list is an array again.
*
* ## Notes
*
* -   Reverses `createView`. Does not change the value, but can return parts of it without a copy.
* -   Call `checkValue` first.
*
* @private
* @param {*} value - value from the model
* @param {Array<string>} tokens - path tokens of the value, with IDs
* @param {*} current - stored value at this path, or `undefined` if there is none
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @throws {AgentPatchError} must not use an array for an ID-based list
* @throws {AgentPatchError} each key of an ID-based list must be the ID of its item
* @returns {*} value with lists as arrays
*
* @example
* var value = {
*     'items': {
*         'eggs': {
*             'id': 'eggs'
*         }
*     }
* };
* var lists = [
*     {
*         'pattern': [ 'items' ],
*         'field': 'id'
*     }
* ];
*
* var out = fromView( value, [], void 0, lists );
* // returns { 'items': [ { 'id': 'eggs' } ] }
*/
function fromView( value, tokens, current, lists ) {
	var isList;
	var keys;
	var out;
	var i;

	if ( typeof value !== 'object' || value === null || !canHoldList( tokens, lists ) ) {
		return value;
	}
	isList = ( findKeyField( tokens, lists ) !== null );

	if ( isList && isObject( value ) ) {
		return convertList( value, tokens, current, lists );
	}
	if ( isList ) {
		throw new AgentPatchError( 'INVALID_ID', formatPointer( tokens ), 'this list must be an object, with the ID of each item as its key' );
	}
	out = ( Array.isArray( value ) ) ? [] : {};
	keys = Object.keys( value );

	for ( i = 0; i < keys.length; i++ ) {
		out[ keys[ i ] ] = fromView( value[ keys[ i ] ], tokens.concat( keys[ i ] ), getChild( current, keys[ i ] ), lists );
	}
	return out;
}


// EXPORTS //

module.exports = fromView;
