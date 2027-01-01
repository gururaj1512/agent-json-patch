'use strict';

// MODULES //

var findValue = require( './find_value.js' );
var add = require( './add.js' );


// MAIN //

/**
* Copies a value to another place in a document (RFC 6902, section 4.5).
*
* ## Notes
*
* -   Does not change the original document.
* -   Both places share the same value. This is safe, as later operations never change a value in place.
* -   Tokens must not be `__proto__`, `constructor` or `prototype`.
*
* @private
* @param {*} document - JSON document
* @param {Array<string>} from - reference tokens of the value to copy
* @param {Array<string>} to - reference tokens of the new place
* @throws {PatchError} `from` must exist
* @throws {PatchError} must be able to add a value at `to`
* @returns {Object} new document (`document`), and the list of operations which undo the change (`undo`)
*
* @example
* var result = copy( [ 'a', 'b' ], [ '0' ], [ '-' ] );
*
* var document = result.document;
* // returns [ 'a', 'b', 'a' ]
*
* var path = result.undo[ 0 ].path;
* // returns '/2'
*/
function copy( document, from, to ) {
	return add( document, to, findValue( document, from ) );
}


// EXPORTS //

module.exports = copy;
