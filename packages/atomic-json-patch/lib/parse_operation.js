'use strict';

// MODULES //

var formatPointer = require( './format_pointer.js' );
var parsePointer = require( './parse_pointer.js' );
var PatchError = require( './patch_error.js' );
var copyValue = require( './copy_value.js' );
var isObject = require( './is_object.js' );
var hasToken = require( './has_token.js' );
var isEqual = require( './is_equal.js' );


// VARIABLES //

var OPERATIONS = [ 'add', 'remove', 'replace', 'move', 'copy', 'test' ];

// Keys which could give access to the prototype of an object:
var FORBIDDEN_KEYS = [ '__proto__', 'constructor', 'prototype' ];


// FUNCTIONS //

/**
* Returns a field of an operation.
*
* @private
* @param {Object} operation - operation
* @param {string} name - field name
* @throws {PatchError} field must exist
* @returns {*} field value
*/
function getField( operation, name ) {
	if ( !hasToken( operation, name ) ) {
		throw new PatchError( 'INVALID_PATCH', null, '`' + name + '` is missing' );
	}
	return operation[ name ];
}

/**
* Splits the pointer in a field into reference tokens which are safe to use as keys.
*
* @private
* @param {Object} operation - operation
* @param {string} name - field name
* @throws {PatchError} field must be a valid JSON Pointer
* @throws {PatchError} pointer must not contain a forbidden key
* @returns {Array<string>} reference tokens
*/
function parseField( operation, name ) {
	var pointer;
	var tokens;
	var i;

	pointer = getField( operation, name );

	// `parsePointer` checks this too, but its message cannot say which field is wrong:
	if ( typeof pointer !== 'string' ) {
		throw new PatchError( 'INVALID_POINTER', null, '`' + name + '` must be a string' );
	}
	tokens = parsePointer( pointer );

	for ( i = 0; i < tokens.length; i++ ) {
		if ( FORBIDDEN_KEYS.includes( tokens[ i ] ) ) {
			throw new PatchError( 'INVALID_PATCH', pointer, 'path must not contain `__proto__`, `constructor` or `prototype`' );
		}
	}
	return tokens;
}

/**
* Tests if a path is inside another path.
*
* @private
* @param {Array<string>} path - reference tokens
* @param {Array<string>} parent - reference tokens of the other path
* @returns {boolean} boolean indicating if a path is inside another path
*/
function isInside( path, parent ) {
	return path.length > parent.length && isEqual( path.slice( 0, parent.length ), parent );
}


// MAIN //

/**
* Checks an operation of a patch and prepares it, so that it can be applied (RFC 6902, section 4).
*
* ## Notes
*
* -   Finds every mistake which can be found without the document.
* -   Ignores fields which the operation does not use.
* -   Copies the value, so that the new document never shares anything with the patch.
*
* @private
* @param {*} operation - operation to check
* @throws {PatchError} must provide a valid operation
* @returns {Object} operation with reference tokens instead of pointers
*
* @example
* var operation = {
*     'op': 'move',
*     'from': '/tags/0',
*     'path': '/title'
* };
* var out = parseOperation( operation );
*
* var from = out.from;
* // returns [ 'tags', '0' ]
*
* var path = out.path;
* // returns [ 'title' ]
*/
function parseOperation( operation ) {
	var value;
	var from;
	var path;
	var op;

	if ( !isObject( operation ) ) {
		throw new PatchError( 'INVALID_PATCH', null, 'operation must be an object' );
	}
	op = getField( operation, 'op' );
	if ( !OPERATIONS.includes( op ) ) {
		throw new PatchError( 'INVALID_PATCH', null, '`op` must be `add`, `remove`, `replace`, `move`, `copy` or `test`' );
	}
	path = parseField( operation, 'path' );

	if ( op === 'remove' && path.length === 0 ) {
		throw new PatchError( 'INVALID_PATCH', '', 'the whole document cannot be removed' );
	}
	if ( op === 'move' || op === 'copy' ) {
		from = parseField( operation, 'from' );
	}
	if ( op === 'move' && isInside( path, from ) ) {
		throw new PatchError( 'INVALID_PATCH', formatPointer( path ), 'a value cannot be moved into itself' );
	}
	if ( op === 'add' || op === 'replace' || op === 'test' ) {
		value = copyValue( getField( operation, 'value' ) );
	}
	return {
		'op': op,
		'path': path,
		'from': from,
		'value': value
	};
}


// EXPORTS //

module.exports = parseOperation;
