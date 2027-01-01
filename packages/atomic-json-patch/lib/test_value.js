'use strict';

// MODULES //

var formatPointer = require( './format_pointer.js' );
var PatchError = require( './patch_error.js' );
var findValue = require( './find_value.js' );
var isEqual = require( './is_equal.js' );


// MAIN //

/**
* Tests that a value in a document equals an expected value (RFC 6902, section 4.6).
*
* ## Notes
*
* -   The order of array items matters, but the order of object keys does not.
* -   Returns the same document and nothing to undo, so that every operation returns the same kind of result.
*
* @private
* @param {*} document - JSON document
* @param {Array<string>} tokens - reference tokens
* @param {*} value - expected value
* @throws {PatchError} path must exist
* @throws {PatchError} values must be equal
* @returns {Object} same document (`document`), and an empty list (`undo`)
*
* @example
* var result = testValue( [ 'a', 'b' ], [ '1' ], 'b' );
*
* var document = result.document;
* // returns [ 'a', 'b' ]
*
* var undo = result.undo;
* // returns []
*/
function testValue( document, tokens, value ) {
	if ( !isEqual( findValue( document, tokens ), value ) ) {
		throw new PatchError( 'TEST_FAILED', formatPointer( tokens ), 'value is not equal to the expected value' );
	}
	return {
		'document': document,
		'undo': []
	};
}


// EXPORTS //

module.exports = testValue;
