'use strict';

// MODULES //

var formatPointer = require( './engine.js' ).formatPointer;
var hasPatternBelow = require( './has_pattern_below.js' );
var AgentPatchError = require( './agent_patch_error.js' );
var parseOptions = require( './parse_options.js' );
var findKeyField = require( './find_key_field.js' );
var isAllowed = require( './is_allowed.js' );
var isObject = require( './is_object.js' );
var getIds = require( './get_ids.js' );


// VARIABLES //

// Low enough to never overflow the call stack. It also stops values which contain themselves:
var MAX_DEPTH = 1000;


// FUNCTIONS //

/**
* Copies the readable items of an ordinary array.
*
* @private
* @param {Array} arr - array to copy
* @param {Array<string>} tokens - path tokens of the array
* @param {Object} options - options, from `parseOptions`
* @throws {AgentPatchError} must contain only JSON values
* @returns {Array} copy, with `null` for each item which is not readable
*
* @example
* var options = parseOptions({
*     'read': [ '/tags/1' ]
* });
*
* var arr = copyArray( [ 'a', 'b' ], [ 'tags' ], options );
* // returns [ null, 'b' ]
*/
function copyArray( arr, tokens, options ) {
	var value;
	var out;
	var i;

	out = [];

	for ( i = 0; i < arr.length; i++ ) {
		value = copyReadable( arr[ i ], tokens.concat( String( i ) ), options );

		// Leaving an item out would change the position of the next ones:
		out.push( ( value === void 0 ) ? null : value );
	}
	return out;
}

/**
* Copies the readable values to an object.
*
* @private
* @param {Array<string>} keys - key of each value
* @param {Array} values - values to copy
* @param {Array<string>} tokens - path tokens of the object or list which has the values
* @param {Object} options - options, from `parseOptions`
* @throws {AgentPatchError} must contain only JSON values
* @returns {Object} copy, without the values which are not readable
*
* @example
* var options = parseOptions({
*     'read': [ '/user/name' ]
* });
*
* var obj = copyEntries( [ 'name', 'role' ], [ 'Ana', 'admin' ], [ 'user' ], options );
* // returns { 'name': 'Ana' }
*/
function copyEntries( keys, values, tokens, options ) {
	var entries;
	var value;
	var i;

	entries = [];

	for ( i = 0; i < keys.length; i++ ) {
		value = copyReadable( values[ i ], tokens.concat( keys[ i ] ), options );

		if ( value !== void 0 ) {
			entries.push( [ keys[ i ], value ] );
		}
	}

	// Unlike `out[ key ] = value`, this keeps a `__proto__` key as ordinary data:
	return Object.fromEntries( entries );
}

/**
* Copies the readable parts of a value.
*
* @private
* @param {*} value - value to copy
* @param {Array<string>} tokens - path tokens of the value
* @param {Object} options - options, from `parseOptions`
* @throws {AgentPatchError} must contain only JSON values
* @throws {AgentPatchError} must not have more than 1,000 levels
* @throws {AgentPatchError} every item of an ID-based list must have a valid and unique ID
* @returns {*} copy, or `undefined` if nothing is readable
*
* @example
* var options = parseOptions({
*     'read': [ '/title' ]
* });
*
* var value = copyReadable( 'Chart', [ 'title' ], options );
* // returns 'Chart'
*
* value = copyReadable( 'admin', [ 'role' ], options );
* // returns undefined
*/
function copyReadable( value, tokens, options ) {
	var isReadable;
	var field;

	isReadable = isAllowed( tokens, options.read );

	// An undefined property counts as absent, as in `JSON.stringify`:
	if ( value === void 0 || ( !isReadable && !hasPatternBelow( tokens, options.read ) ) ) {
		return;
	}
	if ( tokens.length > MAX_DEPTH ) {
		throw new AgentPatchError( 'INVALID_STATE', null, 'state is more than 1,000 levels deep' );
	}
	if ( Array.isArray( value ) ) {
		field = findKeyField( tokens, options.lists );

		if ( field === null ) {
			return copyArray( value, tokens, options );
		}
		return copyEntries( getIds( value, field, tokens ), value, tokens, options );
	}
	if ( isObject( value ) ) {
		return copyEntries( Object.keys( value ), Object.values( value ), tokens, options );
	}
	if ( value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite( value ) ) {
		// If only something below is readable, there is nothing to show, as this value has nothing inside:
		return ( isReadable ) ? value : void 0;
	}
	throw new AgentPatchError( 'INVALID_STATE', formatPointer( tokens ), 'state contains a value which is not JSON' );
}


// MAIN //

/**
* Returns a copy of a state with only what the model may read, and with ID-based lists as objects.
*
* ## Notes
*
* -   Nothing is readable by default.
* -   The copy shares nothing with the state.
*
* @param {*} state - state, with lists as arrays
* @param {Object} options - options
* @param {Array<string>} [options.read=[]] - paths the model may read
* @param {Object} [options.arrayKeys={}] - path of each ID-based list, mapped to the name of its ID field
* @throws {TypeError} must provide valid options
* @throws {Error} each path in the options must be a valid pattern
* @throws {AgentPatchError} readable values must be JSON
* @throws {AgentPatchError} every item of an ID-based list must have a valid and unique ID
* @returns {*} view, or `null` if nothing is readable
*
* @example
* var state = {
*     'items': [
*         {
*             'id': 'eggs',
*             'qty': 6
*         }
*     ],
*     'role': 'customer'
* };
* var options = {
*     'read': [ '/items/**' ],
*     'arrayKeys': {
*         '/items': 'id'
*     }
* };
*
* var view = createView( state, options );
* // returns { 'items': { 'eggs': { 'id': 'eggs', 'qty': 6 } } }
*/
function createView( state, options ) {
	var view;

	options = parseOptions( options );

	if ( state === void 0 ) {
		throw new AgentPatchError( 'INVALID_STATE', null, 'state must be a JSON value' );
	}
	view = copyReadable( state, [], options );
	return ( view === void 0 ) ? null : view;
}


// EXPORTS //

module.exports = createView;
