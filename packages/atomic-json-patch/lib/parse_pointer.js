'use strict';

// MODULES //

var PatchError = require( './patch_error.js' );


// VARIABLES //

// Matches a `~` which is not followed by `0` or `1`:
var RE_INVALID_ESCAPE = /~(?![01])/;

// Matches every escaped `/`:
var RE_ESCAPED_SLASH = /~1/g;

// Matches every escaped `~`:
var RE_ESCAPED_TILDE = /~0/g;


// MAIN //

/**
* Splits a JSON Pointer into reference tokens (RFC 6901, sections 3 and 4).
*
* ## Notes
*
* -   Checks only the syntax, so it accepts unsafe keys, such as `__proto__`.
*
* @param {string} pointer - JSON Pointer
* @throws {PatchError} must provide a string
* @throws {PatchError} pointer must be empty or start with `/`
* @throws {PatchError} each `~` must be followed by `0` or `1`
* @returns {Array<string>} reference tokens
*
* @example
* var tokens = parsePointer( '/a~1b/0' );
* // returns [ 'a/b', '0' ]
*
* @example
* var tokens = parsePointer( '' );
* // returns []
*/
function parsePointer( pointer ) {
	var tokens;
	var i;

	if ( typeof pointer !== 'string' ) {
		throw new PatchError( 'INVALID_POINTER', null, 'pointer must be a string' );
	}

	// An empty pointer refers to the whole document:
	if ( pointer === '' ) {
		return [];
	}
	if ( pointer[ 0 ] !== '/' ) {
		throw new PatchError( 'INVALID_POINTER', pointer, 'pointer must be empty or start with `/`' );
	}
	if ( RE_INVALID_ESCAPE.test( pointer ) ) {
		throw new PatchError( 'INVALID_POINTER', pointer, 'each `~` in a pointer must be followed by `0` or `1`' );
	}

	// Skip the first `/`, as it does not separate two tokens:
	tokens = pointer.slice( 1 ).split( '/' );

	for ( i = 0; i < tokens.length; i++ ) {
		// Decode `~1` first. Otherwise, `~01` would become `/` instead of `~1`:
		tokens[ i ] = tokens[ i ].replace( RE_ESCAPED_SLASH, '/' ).replace( RE_ESCAPED_TILDE, '~' );
	}
	return tokens;
}


// EXPORTS //

module.exports = parsePointer;
