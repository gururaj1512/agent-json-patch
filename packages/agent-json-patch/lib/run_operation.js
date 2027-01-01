'use strict';

// MODULES //

var formatPointer = require( './engine.js' ).formatPointer;
var apply = require( './engine.js' ).apply;
var checkPermissions = require( './check_permissions.js' );
var AgentPatchError = require( './agent_patch_error.js' );
var findKeyField = require( './find_key_field.js' );
var countValues = require( './count_values.js' );
var checkLists = require( './check_lists.js' );
var checkShift = require( './check_shift.js' );
var checkItem = require( './check_item.js' );
var fromView = require( './from_view.js' );
var locate = require( './locate.js' );


// VARIABLES //

// Our own messages, as a message from the patch engine must not reach the model:
var MESSAGES = {
	'NOT_FOUND': 'there is no object or array to add to, or the position is not valid',
	'TEST_FAILED': 'the value at this path is not equal to `value`'
};


// FUNCTIONS //

/**
* Runs an operation with the patch engine.
*
* @private
* @param {*} state - state
* @param {Object} operation - operation with stored positions in its pointers
* @param {Array<string>} tokens - path tokens from the model, for errors
* @throws {AgentPatchError} operation must succeed
* @returns {Object} object with the new `state`, the `undo` patch, and the number of `copied` values
*
* @example
* var operation = {
*     'op': 'add',
*     'path': '/qty',
*     'value': 6
* };
* var out = runEngine( {}, operation, [ 'qty' ] );
*
* var newState = out.state;
* // returns { 'qty': 6 }
*/
function runEngine( state, operation, tokens ) {
	var result;
	var code;

	result = apply( state, [ operation ] );

	if ( !result.ok ) {
		code = result.errors[ 0 ].code;

		if ( Object.hasOwn( MESSAGES, code ) ) {
			throw new AgentPatchError( code, formatPointer( tokens ), MESSAGES[ code ] );
		}
		throw new AgentPatchError( 'INVALID_PATCH', formatPointer( tokens ), 'the operation is not valid' );
	}
	return {
		'state': result.document,
		'undo': result.undo,
		'copied': 0
	};
}

/**
* Finds a value which must exist.
*
* @private
* @param {*} state - state
* @param {Array<string>} tokens - path tokens, with IDs
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @throws {AgentPatchError} value must exist
* @returns {Object} place in the state, from `locate`
*
* @example
* var state = {
*     'qty': 6
* };
* var place = locateExisting( state, [ 'qty' ], [] );
*
* var value = place.value;
* // returns 6
*/
function locateExisting( state, tokens, lists ) {
	var place = locate( state, tokens, lists );

	if ( place.value === void 0 ) {
		throw new AgentPatchError( 'NOT_FOUND', formatPointer( tokens ), ( place.field === null ) ? 'this path does not exist' : 'no item has this ID' );
	}
	return place;
}

/**
* Checks that an operation does not change the ID of an item.
*
* @private
* @param {Object} place - place in the state, from `locate`
* @param {*} value - new value, or `undefined` if the old one is removed
* @param {Array<string>} tokens - path tokens, with IDs
* @param {*} state - state
* @param {Array<Object>} lists - ID-based lists, from `parseArrayKeys`
* @throws {AgentPatchError} ID must stay the same
*
* @example
* var place = {
*     'value': 'Chart'
* };
* checkId( place, 'Report', [ 'title' ], {}, [] );
*/
function checkId( place, value, tokens, state, lists ) {
	var item;

	if ( findKeyField( tokens.slice( 0, -2 ), lists ) !== tokens[ tokens.length - 1 ] ) {
		return;
	}
	item = locate( state, tokens.slice( 0, -1 ), lists );

	if ( item.field !== null && value !== place.value ) {
		throw new AgentPatchError( 'INVALID_ID', formatPointer( tokens ), 'the ID of an item cannot change. Remove the item and add a new one' );
	}
}

/**
* Checks that a value can be removed, and removes it.
*
* @private
* @param {*} state - state
* @param {Array<string>} tokens - path tokens, with IDs
* @param {Object} options - options, from `parseOptions`
* @throws {AgentPatchError} value must exist
* @throws {AgentPatchError} must not remove the ID of an item, or move the items of an array with a named position
* @returns {Object} result, from `runEngine`
*
* @example
* var options = {
*     'read': [],
*     'write': [],
*     'lists': []
* };
* var state = {
*     'qty': 6
* };
* var out = removeValue( state, [ 'qty' ], options );
*
* var newState = out.state;
* // returns {}
*/
function removeValue( state, tokens, options ) {
	var operation;
	var place;

	place = locateExisting( state, tokens, options.lists );
	checkShift( tokens, place.parent, options );
	checkId( place, void 0, tokens, state, options.lists );

	operation = {
		'op': 'remove',
		'path': formatPointer( place.tokens )
	};
	return runEngine( state, operation, tokens );
}

/**
* Checks that a value can be added, and finds its place.
*
* @private
* @param {*} state - state
* @param {Array<string>} tokens - path tokens, with IDs
* @param {*} value - value to add
* @param {Object} options - options, from `parseOptions`
* @throws {AgentPatchError} a new item must have a new ID, which is the same as in its path
* @throws {AgentPatchError} must not change the ID of an item, or move the items of an array with a named position
* @returns {Object} place in the state, from `locate`
*
* @example
* var options = {
*     'read': [],
*     'write': [],
*     'lists': []
* };
* var place = locateNew( {}, [ 'qty' ], 6, options );
*
* var tokens = place.tokens;
* // returns [ 'qty' ]
*/
function locateNew( state, tokens, value, options ) {
	var place = locate( state, tokens, options.lists );

	if ( place.field !== null ) {
		if ( place.value !== void 0 ) {
			throw new AgentPatchError( 'INVALID_ID', formatPointer( tokens ), 'an item with this ID already exists. Use `replace` to change it' );
		}
		checkItem( value, tokens, place.field, void 0 );
	}
	checkShift( tokens, place.parent, options );
	checkId( place, value, tokens, state, options.lists );
	return place;
}

/**
* Adds a value from the model.
*
* @private
* @param {*} state - state
* @param {Array<string>} tokens - path tokens, with IDs
* @param {*} value - value from the model
* @param {Object} options - options, from `parseOptions`
* @throws {AgentPatchError} must be possible to add the value
* @returns {Object} result, from `runEngine`
*
* @example
* var options = {
*     'read': [],
*     'write': [],
*     'lists': []
* };
* var out = addValue( {}, [ 'qty' ], 6, options );
*
* var newState = out.state;
* // returns { 'qty': 6 }
*/
function addValue( state, tokens, value, options ) {
	var operation;
	var current;
	var place;

	place = locateNew( state, tokens, value, options );

	// In an array, `add` shifts the value which is there now, and does not replace it:
	current = ( Array.isArray( place.parent ) ) ? void 0 : place.value;

	operation = {
		'op': 'add',
		'path': formatPointer( place.tokens ),
		'value': fromView( value, tokens, current, options.lists )
	};
	return runEngine( state, operation, tokens );
}

/**
* Replaces a value with one from the model.
*
* @private
* @param {*} state - state
* @param {Array<string>} tokens - path tokens, with IDs
* @param {*} value - value from the model
* @param {Object} options - options, from `parseOptions`
* @throws {AgentPatchError} value must exist
* @throws {AgentPatchError} must not change the ID of an item
* @returns {Object} result, from `runEngine`
*
* @example
* var options = {
*     'read': [],
*     'write': [],
*     'lists': []
* };
* var state = {
*     'qty': 6
* };
* var out = replaceValue( state, [ 'qty' ], 12, options );
*
* var newState = out.state;
* // returns { 'qty': 12 }
*/
function replaceValue( state, tokens, value, options ) {
	var operation;
	var place;

	place = locateExisting( state, tokens, options.lists );

	if ( place.field !== null ) {
		checkItem( value, tokens, place.field, place.value );
	}
	checkId( place, value, tokens, state, options.lists );

	operation = {
		'op': 'replace',
		'path': formatPointer( place.tokens ),
		'value': fromView( value, tokens, place.value, options.lists )
	};
	return runEngine( state, operation, tokens );
}

/**
* Compares a value with one from the model.
*
* @private
* @param {*} state - state
* @param {Array<string>} tokens - path tokens, with IDs
* @param {*} value - value from the model
* @param {Object} options - options, from `parseOptions`
* @throws {AgentPatchError} value must exist
* @throws {AgentPatchError} values must be equal
* @returns {Object} result, from `runEngine`
*
* @example
* var options = {
*     'read': [],
*     'write': [],
*     'lists': []
* };
* var state = {
*     'qty': 6
* };
* var out = testValue( state, [ 'qty' ], 6, options );
*
* var newState = out.state;
* // returns { 'qty': 6 }
*/
function testValue( state, tokens, value, options ) {
	var operation;
	var place;

	place = locateExisting( state, tokens, options.lists );
	operation = {
		'op': 'test',
		'path': formatPointer( place.tokens ),
		'value': fromView( value, tokens, place.value, options.lists )
	};
	return runEngine( state, operation, tokens );
}

/**
* Adds a stored value, without duplicating it.
*
* ## Notes
*
* -   The engine duplicates the value of an `add`, but not of a `copy`. So this puts the value next to the state, and copies it from there.
*
* @private
* @param {*} state - state
* @param {Object} place - place in the state, from `locateNew`
* @param {*} value - stored value
* @param {Array<string>} tokens - path tokens from the model, for errors
* @throws {AgentPatchError} parent must exist
* @returns {Object} result, from `runEngine`
*
* @example
* var place = {
*     'tokens': [ 'b' ]
* };
* var out = addStored( {}, place, 1, [ 'b' ] );
*
* var newState = out.state;
* // returns { 'b': 1 }
*
* var undo = out.undo;
* // returns [ { 'op': 'remove', 'path': '/b' } ]
*/
function addStored( state, place, value, tokens ) {
	var operation;
	var root;
	var out;

	root = {
		'state': state,
		'value': value
	};
	operation = {
		'op': 'copy',
		'from': '/value',
		'path': '/state' + formatPointer( place.tokens )
	};
	out = runEngine( root, operation, tokens );
	out.state = out.state.state;

	// Adding a value has exactly one undo step:
	out.undo[ 0 ].path = out.undo[ 0 ].path.slice( '/state'.length );
	return out;
}

/**
* Copies or moves a value.
*
* ## Notes
*
* -   RFC 6902, sections 4.4 and 4.5: `copy` is an `add`, and `move` is a `remove` and then an `add`.
*
* @private
* @param {*} state - state
* @param {Object} operation - operation, from `parseOperation`
* @param {Object} options - options, from `parseOptions`
* @param {NonNegativeInteger} available - number of values which `copy` may still add
* @throws {AgentPatchError} value must exist
* @throws {AgentPatchError} must be possible to remove the value, and to add it at its new path
* @throws {AgentPatchError} must not copy too many values
* @returns {Object} result, from `runEngine`
*
* @example
* var operation = {
*     'op': 'move',
*     'from': [ 'a' ],
*     'path': [ 'b' ]
* };
* var options = {
*     'read': [],
*     'write': [],
*     'lists': []
* };
* var state = {
*     'a': 1
* };
* var out = transferValue( state, operation, options, 0 );
*
* var newState = out.state;
* // returns { 'b': 1 }
*/
function transferValue( state, operation, options, available ) {
	var removed;
	var tokens;
	var count;
	var place;
	var value;
	var max;
	var out;

	tokens = operation.path;
	value = locateExisting( state, operation.from, options.lists ).value;
	max = ( operation.op === 'copy' ) ? available : Infinity;
	removed = {
		'state': state,
		'undo': [],
		'copied': 0
	};

	if ( operation.op === 'move' ) {
		// Removing and adding an item would move it to the end of its list:
		if ( formatPointer( operation.from ) === formatPointer( tokens ) ) {
			return removed;
		}
		removed = removeValue( state, operation.from, options );
	}
	count = countValues( value, tokens.length, max );

	if ( count > max ) {
		throw new AgentPatchError( 'LIMIT_EXCEEDED', formatPointer( tokens ), 'this patch copies too many values. The limit is ' + options.maxCopiedValues );
	}
	checkLists( value, tokens, options.lists );

	// The removal can change what `path` refers to, so only use the new state from here:
	place = locateNew( removed.state, tokens, value, options );
	out = addStored( removed.state, place, value, tokens );
	out.undo = out.undo.concat( removed.undo );

	if ( operation.op === 'copy' ) {
		out.copied = count;
	}
	return out;
}


// MAIN //

/**
* Runs one operation from the model, if the model may do it.
*
* ## Notes
*
* -   Does not change the state.
* -   Permissions are checked first, so a denied path gives the same error whether or not it exists.
*
* @private
* @param {*} state - state, with lists as arrays
* @param {Object} operation - operation, from `parseOperation`
* @param {Object} options - options, from `parseOptions`
* @param {NonNegativeInteger} available - number of values which `copy` may still add
* @throws {AgentPatchError} operation must be allowed
* @throws {AgentPatchError} operation must succeed
* @returns {Object} object with the new `state`, the `undo` patch, and the number of `copied` values
*
* @example
* var operation = {
*     'op': 'replace',
*     'path': [ 'items', 'eggs', 'qty' ],
*     'value': 12
* };
* var options = {
*     'read': [],
*     'write': [ [ 'items', '**' ] ],
*     'lists': [
*         {
*             'pattern': [ 'items' ],
*             'field': 'id'
*         }
*     ]
* };
* var state = {
*     'items': [
*         {
*             'id': 'eggs',
*             'qty': 6
*         }
*     ]
* };
* var out = runOperation( state, operation, options, 0 );
*
* var newState = out.state;
* // returns { 'items': [ { 'id': 'eggs', 'qty': 12 } ] }
*/
function runOperation( state, operation, options, available ) {
	checkPermissions( operation, options );

	switch ( operation.op ) {
	case 'add':
		return addValue( state, operation.path, operation.value, options );
	case 'remove':
		return removeValue( state, operation.path, options );
	case 'replace':
		return replaceValue( state, operation.path, operation.value, options );
	case 'test':
		return testValue( state, operation.path, operation.value, options );
	default:
		return transferValue( state, operation, options, available );
	}
}


// EXPORTS //

module.exports = runOperation;
