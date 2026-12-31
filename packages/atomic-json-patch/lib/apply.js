'use strict';

// MODULES //

var parseOperation = require( './parse_operation.js' );
var PatchError = require( './patch_error.js' );
var testValue = require( './test_value.js' );
var isObject = require( './is_object.js' );
var replace = require( './replace.js' );
var remove = require( './remove.js' );
var copy = require( './copy.js' );
var move = require( './move.js' );
var add = require( './add.js' );


// FUNCTIONS //

/**
* Tests if a value can be a JSON document.
*
* ## Notes
*
* -   Does not search inside arrays and objects, as this would be slow for a large document.
*
* @private
* @param {*} value - value to test
* @returns {boolean} boolean indicating if a value can be a JSON document
*/
function isDocument( value ) {
	return (
		value === null ||
		typeof value === 'string' ||
		typeof value === 'boolean' ||
		Number.isFinite( value ) ||
		Array.isArray( value ) ||
		isObject( value )
	);
}

/**
* Applies one operation.
*
* @private
* @param {*} document - JSON document
* @param {Object} operation - operation from `parseOperation`
* @throws {PatchError} must be able to apply the operation
* @returns {Object} new document and the list of operations which undo the change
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
* @returns {Object} result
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
*
* @param {*} document - JSON document
* @param {Array<Object>} patch - JSON Patch
* @throws {PatchError} first argument must be a JSON value
* @returns {Object} result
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
