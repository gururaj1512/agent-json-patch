'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var notFoundError = require( './../lib/not_found_error.js' );


// TESTS //

tape( 'notFoundError: the function returns an error with the whole path', function test( t ) {
	var error = notFoundError( {}, [ 'a/b', 'c' ], 0 );
	t.strictEqual( error instanceof PatchError, true, 'returns a PatchError' );
	t.strictEqual( error.code, 'NOT_FOUND', 'has expected code' );
	t.strictEqual( error.path, '/a~1b/c', 'has expected path' );
	t.end();
});

tape( 'notFoundError: the function explains why the path does not exist', function test( t ) {
	var message;

	message = notFoundError( {}, [ 'a', 'b' ], 1 ).message;
	t.strictEqual( message, 'path does not exist', 'last token is missing' );

	message = notFoundError( {}, [ 'a', 'b' ], 0 ).message;
	t.strictEqual( message, 'parent does not exist', 'an earlier token is missing' );

	message = notFoundError( 'Chart', [ 'title', '0' ], 1 ).message;
	t.strictEqual( message, 'parent is not an array or object', 'parent is a string' );

	message = notFoundError( null, [ 'none', 'a' ], 1 ).message;
	t.strictEqual( message, 'parent is not an array or object', 'parent is null' );

	message = notFoundError( [ 'a' ], [ 'tags', '5' ], 1 ).message;
	t.strictEqual( message, 'array position is out of range', 'position is too high' );

	message = notFoundError( [ 'a' ], [ 'tags', '-' ], 1 ).message;
	t.strictEqual( message, 'array position is out of range', 'position is the end of the array' );

	message = notFoundError( [ 'a' ], [ 'tags', '01' ], 1 ).message;
	t.strictEqual( message, 'array position must be a whole number without leading zeros', 'position is not an index' );
	t.end();
});
