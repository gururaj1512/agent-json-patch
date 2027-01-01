'use strict';

// MODULES //

var parseOperation = require( './parse_operation.js' );
var PatchError = require( './patch_error.js' );
var isDocument = require( './is_document.js' );
var testValue = require( './test_value.js' );
var replace = require( './replace.js' );
var remove = require( './remove.js' );
var copy = require( './copy.js' );
var move = require( './move.js' );
var add = require( './add.js' );


// FUNCTIONS //

/**
* Applies one operation.
*
* ## Notes
*
* -   Does not change the original document.
*
* @private
* @param {*} document - JSON document
* @param {Object} operation - operation, from `parseOperation`
* @param {string} operation.op - name of the operation
* @param {Array<string>} operation.path - reference tokens of `path`
* @param {Array<string>} [operation.from] - reference tokens of `from`, for `move` and `copy`
* @param {*} [operation.value] - value, for `add`, `replace` and `test`
* @throws {PatchError} every path must exist, except a new one in `add`, `move` and `copy`
* @throws {PatchError} values must be equal, for `test`
* @returns {Object} new document (`document`), and the list of operations which undo the change (`undo`)
*
* @example
* var operation = {
*     'op': 'remove',
*     'path': [ '0' ]
* };
* var result = applyOperation( [ 'a', 'b' ], operation );
*
* var document = result.document;
* // returns [ 'b' ]
*
* var path = result.undo[ 0 ].path;
* // returns '/0'
*/
function applyOperation( document, operation ) {
	switch ( operation.op ) {
	case 'add':
		return add( document, operation.path, operation.value );
	case 'remove':
		return remove( document, operation.path );
	case 'replace':
		return replace( document, operation.path, operation.value );
	case 'move':
		return move( document, operation.from, operation.path );
	case 'copy':
		return copy( document, operation.from, operation.path );
	case 'test':
		return testValue( document, operation.path, operation.value );
	}
}

/**
* Returns the result for a patch which failed.
*
* @private
* @param {PatchError} error - reason
* @param {(NonNegativeInteger|null)} index - position of the failed operation, or `null` if there is none
* @returns {Object} result with `ok`, which is `false`, and a list with one error (`errors`)
*
* @example
* var error = new PatchError( 'NOT_FOUND', '/tags/5', 'array position is out of range' );
* var result = createFailure( error, 1 );
*
* var ok = result.ok;
* // returns false
*
* var details = result.errors[ 0 ];
* // returns { 'code': 'NOT_FOUND', 'operation': 1, 'path': '/tags/5', 'message': 'array position is out of range' }
*/
function createFailure( error, index ) {
	var details = {
		'code': error.code,
		'operation': index,
		'path': error.path,
		'message': error.message
	};
	return {
		'ok': false,
		'errors': [ details ]
	};
}


// MAIN //

/**
* Applies a JSON Patch completely or not at all (RFC 6902).
*
* ## Notes
*
* -   Does not change the document or the patch.
* -   Checks the whole patch before applying the first operation.
* -   Returns an error if the patch fails, and throws only if the document is not JSON.
* -   Stops at the first operation which fails.
* -   On success, the result has `ok` (`true`), the new document (`document`) and a patch which reverses the change (`undo`).
* -   On failure, the result has `ok` (`false`) and a list with one error (`errors`). The error has a `code`, the position of the operation (`operation`), a `path` and a `message`.
* -   An unexpected error is thrown, so that a bug is never reported as a bad patch.
*
* @param {*} document - JSON document
* @param {Array<Object>} patch - JSON Patch
* @throws {PatchError} first argument must be a JSON value
* @returns {Object} result with the new document, or with an error
*
* @example
* var patch = [
*     {
*         'op': 'add',
*         'path': '/-',
*         'value': 'c'
*     }
* ];
* var result = apply( [ 'a', 'b' ], patch );
*
* var ok = result.ok;
* // returns true
*
* var document = result.document;
* // returns [ 'a', 'b', 'c' ]
*
* var path = result.undo[ 0 ].path;
* // returns '/2'
*
* @example
* var patch = [
*     {
*         'op': 'remove',
*         'path': '/5'
*     }
* ];
* var result = apply( [ 'a', 'b' ], patch );
*
* var ok = result.ok;
* // returns false
*
* var error = result.errors[ 0 ];
* // returns { 'code': 'NOT_FOUND', 'operation': 0, 'path': '/5', 'message': 'array position is out of range' }
*/
function apply( document, patch ) {
	var operations;
	var result;
	var undo;
	var i;

	if ( !isDocument( document ) ) {
		throw new PatchError( 'INVALID_DOCUMENT', null, 'document must be a JSON value' );
	}
	if ( !Array.isArray( patch ) ) {
		return createFailure( new PatchError( 'INVALID_PATCH', null, 'patch must be an array' ), null );
	}
	operations = [];
	undo = [];

	// If an operation fails, `i` is its position:
	try {
		for ( i = 0; i < patch.length; i++ ) {
			operations.push( parseOperation( patch[ i ] ) );
		}

		for ( i = 0; i < operations.length; i++ ) {
			result = applyOperation( document, operations[ i ] );
			document = result.document;
			undo.push( result.undo );
		}
	} catch ( error ) {
		// Do not hide an error which is not about the patch, such as a bug:
		if ( !( error instanceof PatchError ) ) {
			throw error;
		}
		return createFailure( error, i );
	}
	return {
		'ok': true,
		'document': document,

		// Undo the last operation first:
		'undo': undo.reverse().flat()
	};
}


// EXPORTS //

module.exports = apply;
