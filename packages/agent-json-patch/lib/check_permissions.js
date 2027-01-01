'use strict';

// MODULES //

var formatPointer = require( './engine.js' ).formatPointer;
var hasPatternBelow = require( './has_pattern_below.js' );
var AgentPatchError = require( './agent_patch_error.js' );
var findKeyField = require( './find_key_field.js' );
var isAllowed = require( './is_allowed.js' );


// FUNCTIONS //

/**
* Lists the paths which are allowed, so that the model can choose another one.
*
* @private
* @param {Array<Array<string>>} patterns - tokens of each pattern
* @returns {string} end of an error message
*
* @example
* var str = listAllowed( [ [ 'title' ], [ 'cart', '**' ] ] );
* // returns 'Allowed: /title, /cart/**'
*/
function listAllowed( patterns ) {
	if ( patterns.length === 0 ) {
		return 'No path is allowed';
	}
	return 'Allowed: ' + patterns.map( formatPointer ).join( ', ' );
}

/**
* Checks that at least one pattern allows access to a path.
*
* @private
* @param {Array<string>} tokens - path tokens
* @param {Array<Array<string>>} patterns - tokens of each pattern
* @param {string} code - error code
* @param {string} reason - start of the error message
* @throws {AgentPatchError} path must be allowed
*
* @example
* checkAccess( [ 'cart', 'total' ], [ [ 'cart', '**' ] ], 'READ_DENIED', 'you may not read this path' );
*/
function checkAccess( tokens, patterns, code, reason ) {
	if ( !isAllowed( tokens, patterns ) ) {
		throw new AgentPatchError( code, formatPointer( tokens ), reason + '. ' + listAllowed( patterns ) );
	}
}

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


// MAIN //

/**
* Checks that the model may run an operation.
*
* ## Notes
*
* -   Does not look at the state, so the error is the same whether or not a path exists.
*
* @private
* @param {Object} operation - operation, from `parseOperation`
* @param {Object} options - options, from `parseOptions`
* @throws {AgentPatchError} must have read permission for what the operation reads
* @throws {AgentPatchError} must have write permission for what the operation changes
* @throws {AgentPatchError} must have read permission to overwrite an ID-based list
*
* @example
* var operation = {
*     'op': 'remove',
*     'path': [ 'items', 'eggs' ]
* };
* var options = {
*     'read': [],
*     'write': [ [ 'items', '**' ] ],
*     'lists': []
* };
* checkPermissions( operation, options );
*/
function checkPermissions( operation, options ) {
	var op = operation.op;

	if ( op === 'test' ) {
		checkAccess( operation.path, options.read, 'READ_DENIED', 'you may not read this path' );
		return;
	}
	if ( op === 'move' || op === 'copy' ) {
		checkAccess( operation.from, options.read, 'READ_DENIED', 'you may not read this path' );
	}
	if ( op === 'move' ) {
		checkAccess( operation.from, options.write, 'WRITE_DENIED', 'you may not write to this path' );
	}
	checkAccess( operation.path, options.write, 'WRITE_DENIED', 'you may not write to this path' );

	// Otherwise, overwriting a list could delete an item which the model cannot see:
	if ( op !== 'remove' && canHoldList( operation.path, options.lists ) ) {
		checkAccess( operation.path, options.read, 'READ_DENIED', 'this path can hold a list with IDs, so you may only overwrite it if you can read it' );
	}
}


// EXPORTS //

module.exports = checkPermissions;
