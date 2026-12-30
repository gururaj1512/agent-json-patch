'use strict';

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
* -   Returns `null` instead of throwing, as pointers often come from a patch we did not write.
* -   Checks only the syntax, so it accepts unsafe keys, such as `__proto__`.
*
* @param {string} pointer - JSON Pointer
* @returns {(Array<string>|null)} reference tokens or null
*
* @example
* var tokens = parsePointer( '/a~1b/0' );
* // returns [ 'a/b', '0' ]
*
* @example
* var tokens = parsePointer( '' );
* // returns []
*
* @example
* var tokens = parsePointer( 'a/b' );
* // returns null
*/
function parsePointer( pointer ) {
	var tokens;
	var i;

	if ( typeof pointer !== 'string' ) {
		return null;
	}

	// An empty pointer refers to the whole document:
	if ( pointer === '' ) {
		return [];
	}
	if ( pointer[ 0 ] !== '/' || RE_INVALID_ESCAPE.test( pointer ) ) {
		return null;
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
