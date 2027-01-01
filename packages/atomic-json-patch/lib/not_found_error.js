'use strict';

// MODULES //

var formatPointer = require( './format_pointer.js' );
var PatchError = require( './patch_error.js' );
var isObject = require( './is_object.js' );
var isIndex = require( './is_index.js' );


// FUNCTIONS //

/**
* Explains why there is no value at a token.
*
* @private
* @param {*} parent - value which should contain the token
* @param {string} token - reference token
* @param {boolean} isLast - boolean indicating if the token is the last one of its path
* @returns {string} reason
*
* @example
* var reason = explain( [ 'a' ], '5', true );
* // returns 'array position is out of range'
*/
function explain( parent, token, isLast ) {
	if ( Array.isArray( parent ) ) {
		// `-` is the position after the last item, so it is always out of range:
		if ( token === '-' || isIndex( token ) ) {
			return 'array position is out of range';
		}
		return 'array position must be a whole number without leading zeros';
	}
	if ( !isObject( parent ) ) {
		return 'parent is not an array or object';
	}
	return ( isLast ) ? 'path does not exist' : 'parent does not exist';
}


// MAIN //

/**
* Returns the error for a path which does not exist.
*
* @private
* @param {*} parent - value which should contain the missing token
* @param {Array<string>} tokens - reference tokens of the whole path
* @param {NonNegativeInteger} index - position of the missing token in `tokens`
* @returns {PatchError} error
*
* @example
* var error = notFoundError( [ 'a' ], [ 'tags', '5' ], 1 );
*
* var path = error.path;
* // returns '/tags/5'
*/
function notFoundError( parent, tokens, index ) {
	var reason = explain( parent, tokens[ index ], index === tokens.length - 1 );
	return new PatchError( 'NOT_FOUND', formatPointer( tokens ), reason );
}


// EXPORTS //

module.exports = notFoundError;
