'use strict';

// MODULES //

var findKeyField = require( './find_key_field.js' );
var canHoldList = require( './can_hold_list.js' );
var getIds = require( './get_ids.js' );


// MAIN //

/**
* Checks the IDs of every ID-based list in a stored value.
*
* @private
* @param {*} value - value, with lists as arrays
* @param {Array<string>} tokens - path tokens of the value, with IDs
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @throws {AgentPatchError} every item must have a valid and unique ID
*
* @example
* var value = [
*     {
*         'id': 'eggs'
*     }
* ];
* var lists = [
*     {
*         'pattern': [ 'items' ],
*         'field': 'id'
*     }
* ];
* checkLists( value, [ 'items' ], lists );
*/
function checkLists( value, tokens, lists ) {
	var values;
	var field;
	var keys;
	var i;

	if ( typeof value !== 'object' || value === null || !canHoldList( tokens, lists ) ) {
		return;
	}
	field = findKeyField( tokens, lists );
	values = Object.values( value );
	keys = ( field !== null && Array.isArray( value ) ) ? getIds( value, field, tokens ) : Object.keys( value );

	for ( i = 0; i < keys.length; i++ ) {
		checkLists( values[ i ], tokens.concat( keys[ i ] ), lists );
	}
}


// EXPORTS //

module.exports = checkLists;
