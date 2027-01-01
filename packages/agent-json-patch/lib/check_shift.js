'use strict';

// MODULES //

var formatPointer = require( './engine.js' ).formatPointer;
var AgentPatchError = require( './agent_patch_error.js' );
var matchesPattern = require( './matches_pattern.js' );
var findKeyField = require( './find_key_field.js' );


// VARIABLES //

// Array index (RFC 6901, section 4):
var RE_INDEX = /^(?:0|[1-9][0-9]*)$/;


// FUNCTIONS //

/**
* Tests if a pattern names one position of an array.
*
* @private
* @param {Array<string>} tokens - path tokens of the array
* @param {Array<Array<string>>} patterns - tokens of each pattern
* @returns {boolean} boolean indicating if a pattern names a position
*
* @example
* var bool = namesPosition( [ 'notes' ], [ [ 'notes', '0', 'text' ] ] );
* // returns true
*
* bool = namesPosition( [ 'notes' ], [ [ 'notes', '*', 'text' ] ] );
* // returns false
*/
function namesPosition( tokens, patterns ) {
	var N;
	var i;

	N = tokens.length;

	for ( i = 0; i < patterns.length; i++ ) {
		if ( patterns[ i ].length > N && RE_INDEX.test( patterns[ i ][ N ] ) && matchesPattern( tokens, patterns[ i ].slice( 0, N ) ) ) {
			return true;
		}
	}
	return false;
}


// MAIN //

/**
* Checks that adding or removing a value cannot move an array item to a position with other permissions.
*
* ## Notes
*
* -   For `move`, check `from` first, and `path` after the value is removed, as the removal can change what `path` refers to.
*
* @private
* @param {Array<string>} tokens - path tokens of the value, with IDs
* @param {*} parent - object or array which holds the value
* @param {Object} options - options, from `parseOptions`
* @throws {AgentPatchError} must not add or remove items if an option names a position of the array
*
* @example
* var options = {
*     'read': [ [ 'notes', '*' ] ],
*     'write': [ [ 'notes', '*' ] ],
*     'lists': []
* };
* checkShift( [ 'notes', '0' ], [ 'a', 'b' ], options );
*/
function checkShift( tokens, parent, options ) {
	var patterns;
	var path;
	var i;

	if ( !Array.isArray( parent ) ) {
		return;
	}
	path = tokens.slice( 0, -1 );

	// In an ID-based list, permissions follow the ID and not the position:
	if ( findKeyField( path, options.lists ) !== null ) {
		return;
	}
	patterns = options.read.concat( options.write );

	for ( i = 0; i < options.lists.length; i++ ) {
		patterns.push( options.lists[ i ].pattern );
	}
	if ( namesPosition( path, patterns ) ) {
		throw new AgentPatchError( 'WRITE_DENIED', formatPointer( tokens ), 'you may not add or remove items in this array, only replace them' );
	}
}


// EXPORTS //

module.exports = checkShift;
