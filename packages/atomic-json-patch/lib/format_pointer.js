'use strict';

// VARIABLES //

// Matches every `~`:
var RE_TILDE = /~/g;

// Matches every `/`:
var RE_SLASH = /\//g;


// MAIN //

/**
* Joins reference tokens into a JSON Pointer (RFC 6901, section 3).
*
* ## Notes
*
* -   The error message does not include the tokens, as they may be private.
*
* @param {Array<string>} tokens - reference tokens
* @throws {TypeError} must provide an array of strings
* @returns {string} JSON Pointer
*
* @example
* var pointer = formatPointer( [ 'a/b', '0' ] );
* // returns '/a~1b/0'
*
* @example
* var pointer = formatPointer( [] );
* // returns ''
*/
function formatPointer( tokens ) {
	var pointer;
	var i;

	if ( !Array.isArray( tokens ) ) {
		throw new TypeError( 'invalid argument. Must provide an array of strings.' );
	}
	pointer = '';

	for ( i = 0; i < tokens.length; i++ ) {
		if ( typeof tokens[ i ] !== 'string' ) {
			throw new TypeError( 'invalid argument. Must provide an array of strings.' );
		}

		// Encode `~` first. Otherwise, `/` would become `~01` instead of `~1`:
		pointer += '/' + tokens[ i ].replace( RE_TILDE, '~0' ).replace( RE_SLASH, '~1' );
	}
	return pointer;
}


// EXPORTS //

module.exports = formatPointer;
