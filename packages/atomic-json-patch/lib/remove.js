'use strict';

// MODULES //

var notFoundError = require( './not_found_error.js' );
var formatPointer = require( './format_pointer.js' );
var copyPath = require( './copy_path.js' );
var hasToken = require( './has_token.js' );


// MAIN //

/**
* Removes a value from a document (RFC 6902, section 4.2).
*
* ## Notes
*
* -   Does not change the original document.
* -   Items after a removed array item move one position to the left.
* -   Tokens must not be `__proto__`, `constructor` or `prototype`.
*
* @private
* @param {*} document - JSON document
* @param {Array<string>} tokens - reference tokens, with at least one token
* @throws {PatchError} path must exist
* @returns {Object} new document (`document`), and the list of operations which undo the change (`undo`)
*
* @example
* var result = remove( [ 'a', 'b', 'c' ], [ '1' ] );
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
function remove( document, tokens ) {
	var parent;
	var token;
	var copy;
	var undo;

	copy = copyPath( document, tokens );
	parent = copy.parent;
	token = tokens[ tokens.length - 1 ];

	if ( !hasToken( parent, token ) ) {
		throw notFoundError( parent, tokens, tokens.length - 1 );
	}
	undo = {
		'op': 'add',
		'path': formatPointer( tokens ),
		'value': parent[ token ]
	};

	if ( Array.isArray( parent ) ) {
		// Unlike `delete`, this does not leave a hole in the array:
		parent.splice( Number( token ), 1 );
	} else {
		delete parent[ token ];
	}
	return {
		'document': copy.document,
		'undo': [ undo ]
	};
}


// EXPORTS //

module.exports = remove;
