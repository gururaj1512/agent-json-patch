'use strict';

// MODULES //

var notFoundError = require( './not_found_error.js' );
var hasToken = require( './has_token.js' );


// MAIN //

/**
* Finds the value at a path (RFC 6901, section 4).
*
* ## Notes
*
* -   Returns the value itself, not a copy.
* -   Returns the whole document if there are no tokens.
*
* @private
* @param {*} document - JSON document
* @param {Array<string>} tokens - reference tokens
* @throws {PatchError} path must exist
* @returns {*} value at the path
*
* @example
* var document = {
*     'tags': [ 'draft', 'sales' ]
* };
*
* var value = findValue( document, [ 'tags', '1' ] );
* // returns 'sales'
*/
function findValue( document, tokens ) {
	var value;
	var i;

	value = document;

	for ( i = 0; i < tokens.length; i++ ) {
		if ( !hasToken( value, tokens[ i ] ) ) {
			throw notFoundError( value, tokens, i );
		}
		value = value[ tokens[ i ] ];
	}
	return value;
}


// EXPORTS //

module.exports = findValue;
