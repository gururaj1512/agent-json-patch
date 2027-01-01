'use strict';

// MODULES //

var PatchError = require( './patch_error.js' );


// VARIABLES //

// Matches every `~`:
var RE_TILDE = /~/g;

// Matches every `/`:
var RE_SLASH = /\//g;


// FUNCTIONS //

/**
* Tests if a value is an array of strings.
*
* @private
* @param {*} value - value to test
* @returns {boolean} boolean indicating if a value is an array of strings
*
* @example
* var bool = isStringArray( [ 'a', '0' ] );
* // returns true
*
* bool = isStringArray( [ 'a', 0 ] );
* // returns false
*
* bool = isStringArray( 'a' );
* // returns false
*/
function isStringArray( value ) {
	var i;

	if ( !Array.isArray( value ) ) {
		return false;
	}

	for ( i = 0; i < value.length; i++ ) {
		if ( typeof value[ i ] !== 'string' ) {
			return false;
		}
	}
	return true;
}


// MAIN //

/**
* Joins reference tokens into a JSON Pointer (RFC 6901, section 3).
*
* ## Notes
*
* -   Encodes `~` as `~0` and `/` as `~1`.
* -   Returns an empty string, which refers to the whole document, if there are no tokens.
*
* @param {Array<string>} tokens - reference tokens
* @throws {PatchError} must provide an array of strings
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

	if ( !isStringArray( tokens ) ) {
		throw new PatchError( 'INVALID_POINTER', null, 'tokens must be an array of strings' );
	}
	pointer = '';

	for ( i = 0; i < tokens.length; i++ ) {
		// Encode `~` first. Otherwise, `/` would become `~01` instead of `~1`:
		pointer += '/' + tokens[ i ].replace( RE_TILDE, '~0' ).replace( RE_SLASH, '~1' );
	}
	return pointer;
}


// EXPORTS //

module.exports = formatPointer;
