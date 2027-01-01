'use strict';

// MODULES //

var notFoundError = require( './not_found_error.js' );
var formatPointer = require( './format_pointer.js' );
var copyPath = require( './copy_path.js' );
var hasToken = require( './has_token.js' );
var add = require( './add.js' );


// MAIN //

/**
* Replaces a value in a document (RFC 6902, section 4.3).
*
* ## Notes
*
* -   Does not change the original document.
* -   Replaces the whole document if there are no tokens.
* -   Unlike `add`, never creates a new property or item.
* -   Does not copy the value, so copy it first if it comes from a patch.
* -   Tokens must not be `__proto__`, `constructor` or `prototype`.
*
* @private
* @param {*} document - JSON document
* @param {Array<string>} tokens - reference tokens
* @param {*} value - new value
* @throws {PatchError} path must exist
* @returns {Object} new document (`document`), and the list of operations which undo the change (`undo`)
*
* @example
* var result = replace( [ 'a', 'b' ], [ '1' ], 'c' );
*
* var document = result.document;
* // returns [ 'a', 'c' ]
*
* var path = result.undo[ 0 ].path;
* // returns '/1'
*
* var value = result.undo[ 0 ].value;
* // returns 'b'
*/
function replace( document, tokens, value ) {
	var parent;
	var token;
	var copy;
	var undo;

	// No tokens means the whole document, which `add` replaces too:
	if ( tokens.length === 0 ) {
		return add( document, tokens, value );
	}
	copy = copyPath( document, tokens );
	parent = copy.parent;
	token = tokens[ tokens.length - 1 ];

	// Unlike `add`, never create a new property or item:
	if ( !hasToken( parent, token ) ) {
		throw notFoundError( parent, tokens, tokens.length - 1 );
	}
	undo = {
		'op': 'replace',
		'path': formatPointer( tokens ),
		'value': parent[ token ]
	};
	parent[ token ] = value;

	return {
		'document': copy.document,
		'undo': [ undo ]
	};
}


// EXPORTS //

module.exports = replace;
