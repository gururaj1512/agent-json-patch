'use strict';

// MODULES //

var tape = require( 'tape' );
var parsePointer = require( './../lib/engine.js' ).parsePointer;
var AgentPatchError = require( './../lib/agent_patch_error.js' );


// FUNCTIONS //

/**
* Throws an error, so that a test can look for this function in the stack trace.
*
* @private
* @throws {AgentPatchError} always
*/
function throwError() {
	throw new AgentPatchError( 'NOT_FOUND', '/a', 'path does not exist' );
}


// TESTS //

tape( 'AgentPatchError: the error has a name, code, path and message', function test( t ) {
	var error = new AgentPatchError( 'NOT_FOUND', '/a', 'path does not exist' );
	t.strictEqual( error.name, 'AgentPatchError', 'has a name' );
	t.strictEqual( error.code, 'NOT_FOUND', 'has a code' );
	t.strictEqual( error.path, '/a', 'has a path' );
	t.strictEqual( error.message, 'path does not exist', 'has a message' );
	t.strictEqual( error.toString(), 'AgentPatchError: path does not exist', 'can be printed' );
	t.end();
});

tape( 'AgentPatchError: the error is an instance of `Error` and `AgentPatchError`', function test( t ) {
	var error = new AgentPatchError( 'NOT_FOUND', null, 'path does not exist' );
	t.strictEqual( error instanceof Error, true, 'is an Error' );
	t.strictEqual( error instanceof AgentPatchError, true, 'is a AgentPatchError' );
	t.strictEqual( error.constructor, AgentPatchError, 'has the right constructor' );
	t.strictEqual( new Error( 'a' ) instanceof AgentPatchError, false, 'other errors are not a AgentPatchError' );
	t.end();
});

tape( 'AgentPatchError: the stack trace starts where the error was thrown', function test( t ) {
	var lines;
	try {
		throwError();
	} catch ( error ) {
		lines = error.stack.split( '\n' );
	}
	t.strictEqual( lines[ 0 ], 'AgentPatchError: path does not exist', 'starts with the name and message' );
	t.ok( lines[ 1 ].includes( 'throwError' ), 'points to the function which threw the error' );
	t.end();
});

tape( 'AgentPatchError: the error is not the one of the patch engine', function test( t ) {
	try {
		parsePointer( 'a' );
		t.fail( 'should throw' );
	} catch ( error ) {
		t.strictEqual( error instanceof AgentPatchError, false, 'an error of the engine is not an AgentPatchError' );
	}
	t.end();
});
