'use strict';

// MODULES //

var findValue = require( './find_value.js' );
var isEqual = require( './is_equal.js' );
var remove = require( './remove.js' );
var add = require( './add.js' );


// MAIN //

/**
* Moves a value to another place in a document (RFC 6902, section 4.4).
*
* ## Notes
*
* -   Removes the value first, so `to` refers to the document without it.
* -   `to` must not be inside `from`, as a value cannot be moved into itself.
*
* @private
* @param {*} document - JSON document
* @param {Array<string>} from - reference tokens of the value to move
* @param {Array<string>} to - reference tokens of the new place
* @throws {PatchError} `from` must exist
* @throws {PatchError} must be able to add a value at `to`
* @returns {Object} new document (`document`), and operations which undo the change (`undo`)
*
* @example
* var result = move( [ 'a', 'b', 'c' ], [ '0' ], [ '2' ] );
*
* var document = result.document;
* // returns [ 'b', 'c', 'a' ]
*/
function move( document, from, to ) {
	var removed;
	var added;
	var value;

	value = findValue( document, from );

	if ( isEqual( from, to ) ) {
		return {
			'document': document,
			'undo': []
		};
	}
	removed = remove( document, from );
	added = add( removed.document, to, value );

	return {
		'document': added.document,

		// Undo the last step first:
		'undo': added.undo.concat( removed.undo )
	};
}


// EXPORTS //

module.exports = move;
