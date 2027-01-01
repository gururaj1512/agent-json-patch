'use strict';

// MODULES //

var parsePointer = require( './engine.js' ).parsePointer;
var isForbiddenKey = require( './is_forbidden_key.js' );
var AgentPatchError = require( './agent_patch_error.js' );
var checkValue = require( './check_value.js' );
var isObject = require( './is_object.js' );


// VARIABLES //

var OPERATIONS = [ 'add', 'remove', 'replace', 'move', 'copy', 'test' ];


// FUNCTIONS //

/**
* Splits the pointer in a field of an operation into tokens.
*
* @private
* @param {Object} operation - operation
* @param {string} name - field name, either `path` or `from`
* @throws {AgentPatchError} field must be a string
* @throws {AgentPatchError} field must be a valid JSON Pointer
* @throws {AgentPatchError} field must not contain a forbidden key
* @returns {Array<string>} path tokens
*
* @example
* var operation = {
*     'path': '/items/eggs'
* };
* var tokens = parseField( operation, 'path' );
* // returns [ 'items', 'eggs' ]
*/
function parseField( operation, name ) {
	var pointer;
	var tokens;

	pointer = operation[ name ];

	if ( typeof pointer !== 'string' ) {
		throw new AgentPatchError( 'INVALID_PATCH', null, '`' + name + '` must be a string' );
	}
	try {
		tokens = parsePointer( pointer );
	} catch {
		throw new AgentPatchError( 'INVALID_PATCH', pointer, '`' + name + '` must be empty or start with `/`, and each `~` in it must be followed by `0` or `1`' );
	}
	if ( tokens.some( isForbiddenKey ) ) {
		throw new AgentPatchError( 'INVALID_PATCH', pointer, '`' + name + '` must not contain `__proto__`, `constructor` or `prototype`' );
	}
	return tokens;
}


// MAIN //

/**
* Checks the form of an operation, and splits its pointers into tokens (RFC 6902, section 4).
*
* ## Notes
*
* -   Finds every mistake which can be found without the state.
*
* @private
* @param {*} operation - operation from the model
* @throws {AgentPatchError} must provide a valid operation
* @throws {AgentPatchError} `value` must be JSON without forbidden keys
* @throws {AgentPatchError} must not remove the whole state
* @throws {AgentPatchError} must not move a value into itself
* @returns {Object} operation with tokens instead of pointers
*
* @example
* var operation = {
*     'op': 'remove',
*     'path': '/items/eggs'
* };
* var out = parseOperation( operation );
*
* var path = out.path;
* // returns [ 'items', 'eggs' ]
*/
function parseOperation( operation ) {
	var out;
	var op;

	if ( !isObject( operation ) ) {
		throw new AgentPatchError( 'INVALID_PATCH', null, 'operation must be an object' );
	}
	op = operation.op;

	if ( !OPERATIONS.includes( op ) ) {
		throw new AgentPatchError( 'INVALID_PATCH', null, '`op` must be `add`, `remove`, `replace`, `move`, `copy` or `test`' );
	}
	out = {
		'op': op,
		'path': parseField( operation, 'path' )
	};

	if ( op === 'remove' && operation.path === '' ) {
		throw new AgentPatchError( 'INVALID_PATCH', '', 'the whole state cannot be removed' );
	}
	if ( op === 'move' || op === 'copy' ) {
		out.from = parseField( operation, 'from' );
	}

	// Every path below `from` starts with `from` and a `/`:
	if ( op === 'move' && operation.path.startsWith( operation.from + '/' ) ) {
		throw new AgentPatchError( 'INVALID_PATCH', operation.path, 'a value cannot be moved into itself' );
	}
	if ( op === 'add' || op === 'replace' || op === 'test' ) {
		if ( operation.value === void 0 ) {
			throw new AgentPatchError( 'INVALID_PATCH', operation.path, '`value` is missing' );
		}
		checkValue( operation.value, out.path.length );
		out.value = operation.value;
	}
	return out;
}


// EXPORTS //

module.exports = parseOperation;
