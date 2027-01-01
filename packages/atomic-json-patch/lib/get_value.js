'use strict';

// MODULES //

var hasForbiddenKey = require( './has_forbidden_key.js' );
var parsePointer = require( './parse_pointer.js' );
var PatchError = require( './patch_error.js' );
var isDocument = require( './is_document.js' );
var findValue = require( './find_value.js' );


// MAIN //

/**
* Returns the value at a JSON Pointer (RFC 6901).
*
* ## Notes
*
* -   Returns the value itself, not a copy.
* -   Throws an error if the path does not exist, so that a missing value cannot be mistaken for a real one.
*
* @param {*} document - JSON document
* @param {string} pointer - JSON Pointer
* @throws {PatchError} first argument must be a JSON value
* @throws {PatchError} second argument must be a valid JSON Pointer
* @throws {PatchError} pointer must not contain a forbidden key
* @throws {PatchError} path must exist
* @returns {*} value at the pointer
*
* @example
* var document = {
*     'tags': [ 'draft', 'sales' ]
* };
*
* var value = getValue( document, '/tags/1' );
* // returns 'sales'
*/
function getValue( document, pointer ) {
	var tokens;

	if ( !isDocument( document ) ) {
		throw new PatchError( 'INVALID_DOCUMENT', null, 'document must be a JSON value' );
	}
	tokens = parsePointer( pointer );

	if ( hasForbiddenKey( tokens ) ) {
		throw new PatchError( 'INVALID_POINTER', pointer, 'path must not contain `__proto__`, `constructor` or `prototype`' );
	}
	return findValue( document, tokens );
}


// EXPORTS //

module.exports = getValue;
