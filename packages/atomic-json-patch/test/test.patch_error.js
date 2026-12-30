'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );


// FUNCTIONS //

/**
* Throws an error, so that a test can look for this function in the stack trace.
*
* @private
* @throws {PatchError} always
*/
function throwError() {
	throw new PatchError( 'NOT_FOUND', '/a', 'path does not exist' );
}


// TESTS //

tape( 'PatchError: the error has a name, code, path and message', function test( t ) {
	var error = new PatchError( 'NOT_FOUND', '/a', 'path does not exist' );
	t.strictEqual( error.name, 'PatchError', 'has a name' );
	t.strictEqual( error.code, 'NOT_FOUND', 'has a code' );
	t.strictEqual( error.path, '/a', 'has a path' );
	t.strictEqual( error.message, 'path does not exist', 'has a message' );
	t.strictEqual( error.toString(), 'PatchError: path does not exist', 'can be printed' );
	t.end();
});

tape( 'PatchError: the error is an instance of `Error` and `PatchError`', function test( t ) {
	var error = new PatchError( 'NOT_FOUND', null, 'path does not exist' );
	t.strictEqual( error instanceof Error, true, 'is an Error' );
	t.strictEqual( error instanceof PatchError, true, 'is a PatchError' );
	t.strictEqual( error.constructor, PatchError, 'has the right constructor' );
	t.strictEqual( new Error( 'a' ) instanceof PatchError, false, 'other errors are not a PatchError' );
	t.end();
});

tape( 'PatchError: the stack trace starts where the error was thrown', function test( t ) {
	var lines;
	try {
		throwError();
	} catch ( error ) {
		lines = error.stack.split( '\n' );
	}
	t.strictEqual( lines[ 0 ], 'PatchError: path does not exist', 'starts with the name and message' );
	t.ok( lines[ 1 ].includes( 'throwError' ), 'points to the function which threw the error' );
	t.end();
});
