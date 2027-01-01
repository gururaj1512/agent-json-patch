'use strict';

// MODULES //

var hasForbiddenKey = require( './has_forbidden_key.js' );
var formatPointer = require( './format_pointer.js' );
var parsePointer = require( './parse_pointer.js' );
var PatchError = require( './patch_error.js' );
var copyValue = require( './copy_value.js' );
var isObject = require( './is_object.js' );
var hasToken = require( './has_token.js' );
var isEqual = require( './is_equal.js' );


// VARIABLES //

var OPERATIONS = [ 'add', 'remove', 'replace', 'move', 'copy', 'test' ];


// FUNCTIONS //

/**
* Returns a field of an operation.
*
* ## Notes
*
* -   An undefined field counts as missing, but `null` is a value.
*
* @private
* @param {Object} operation - operation as written in the patch
* @param {string} name - field name, such as `path`
* @throws {PatchError} field must exist
* @returns {*} field value
*
* @example
* var operation = {
*     'op': 'remove',
*     'path': '/title'
* };
*
* var path = getField( operation, 'path' );
* // returns '/title'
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
* @param {Object} operation - operation as written in the patch
* @param {string} name - field name, either `path` or `from`
* @throws {PatchError} field must exist
* @throws {PatchError} field must be a valid JSON Pointer
* @throws {PatchError} pointer must not contain a forbidden key
* @returns {Array<string>} reference tokens
*
* @example
* var operation = {
*     'op': 'remove',
*     'path': '/a~1b/0'
* };
*
* var tokens = parseField( operation, 'path' );
* // returns [ 'a/b', '0' ]
*/
function parseField( operation, name ) {
	var pointer;
	var tokens;

	pointer = getField( operation, name );

	// `parsePointer` checks this too, but its message cannot say which field is wrong:
	if ( typeof pointer !== 'string' ) {
		throw new PatchError( 'INVALID_POINTER', null, '`' + name + '` must be a string' );
	}
	tokens = parsePointer( pointer );

	if ( hasForbiddenKey( tokens ) ) {
		throw new PatchError( 'INVALID_PATCH', pointer, 'path must not contain `__proto__`, `constructor` or `prototype`' );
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
*
* @example
* var bool = isInside( [ 'a', 'b' ], [ 'a' ] );
* // returns true
*
* // A path is not inside itself:
* bool = isInside( [ 'a' ], [ 'a' ] );
* // returns false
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
* -   In the result, `from` and `value` are `undefined` if the operation does not use them.
* -   Copies the value, so that the new document never shares anything with the patch.
*
* @private
* @param {*} operation - operation to check
* @throws {PatchError} must provide an object
* @throws {PatchError} `op` must be the name of an operation
* @throws {PatchError} every field which the operation uses must exist
* @throws {PatchError} `path` and `from` must be valid JSON Pointers without a forbidden key
* @throws {PatchError} `value` must be a JSON value with at most 1,000 levels
* @throws {PatchError} must not remove the whole document
* @throws {PatchError} must not move a value into itself
* @returns {Object} operation with its name (`op`), the reference tokens of its pointers (`path` and `from`) and a copy of its value (`value`)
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
