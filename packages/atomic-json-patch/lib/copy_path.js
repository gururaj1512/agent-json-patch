'use strict';

// MODULES //

var notFoundError = require( './not_found_error.js' );
var hasToken = require( './has_token.js' );
var isObject = require( './is_object.js' );


// FUNCTIONS //

/**
* Copies an array or object, but not the values inside it.
*
* ## Notes
*
* -   Keeps a `__proto__` key as ordinary data.
*
* @private
* @param {*} value - value to copy
* @returns {*} copy, or the value itself if it is not an array or object
*
* @example
* var arr = [ 1, 2 ];
*
* var copy = copyContainer( arr );
* // returns [ 1, 2 ]
*
* var bool = ( copy === arr );
* // returns false
*
* @example
* var value = copyContainer( 'a' );
* // returns 'a'
*/
function copyContainer( value ) {
	if ( Array.isArray( value ) ) {
		return value.slice();
	}
	if ( isObject( value ) ) {
		// Unlike `Object.assign`, this keeps a `__proto__` key as ordinary data:
		return {
			...value
		};
	}
	return value;
}


// MAIN //

/**
* Copies the arrays and objects along a path, so that the last one can be changed safely.
*
* ## Notes
*
* -   Everything outside the path is shared with the original document.
* -   Does not check the last token, as `add` may create it.
* -   Tokens must not be `__proto__`, `constructor` or `prototype`.
*
* @private
* @param {*} document - JSON document
* @param {Array<string>} tokens - reference tokens, with at least one token
* @throws {PatchError} every token except the last one must exist
* @throws {PatchError} parent of the last token must be an array or object
* @returns {Object} new document (`document`), and the array or object in it which holds the last token (`parent`)
*
* @example
* var document = {
*     'tags': [ 'draft' ]
* };
*
* var copy = copyPath( document, [ 'tags', '-' ] );
*
* copy.parent.push( 'sales' );
*
* var tags = copy.document.tags;
* // returns [ 'draft', 'sales' ]
*
* tags = document.tags;
* // returns [ 'draft' ]
*/
function copyPath( document, tokens ) {
	var parent;
	var child;
	var root;
	var i;

	root = copyContainer( document );
	parent = root;

	for ( i = 0; i < tokens.length - 1; i++ ) {
		if ( !hasToken( parent, tokens[ i ] ) ) {
			throw notFoundError( parent, tokens, i );
		}
		child = copyContainer( parent[ tokens[ i ] ] );

		// `parent` is already a copy, so this does not change the original document:
		parent[ tokens[ i ] ] = child;
		parent = child;
	}
	if ( !Array.isArray( parent ) && !isObject( parent ) ) {
		throw notFoundError( parent, tokens, i );
	}
	return {
		'document': root,
		'parent': parent
	};
}


// EXPORTS //

module.exports = copyPath;
