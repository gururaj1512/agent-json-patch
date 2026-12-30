'use strict';

// MODULES //

var tape = require( 'tape' );
var main = require( 'atomic-json-patch' );


// TESTS //

tape( 'require: the package exports only its public functions', function test( t ) {
	t.deepEqual( Object.keys( main ).sort(), [ 'formatPointer', 'parsePointer' ], 'exports expected names' );
	t.end();
});

tape( 'require: the pointer example in the README works', function test( t ) {
	t.deepEqual( main.parsePointer( '/a~1b/0' ), [ 'a/b', '0' ], 'returns expected value' );
	t.strictEqual( main.formatPointer( [ 'a/b', '0' ] ), '/a~1b/0', 'returns expected value' );
	t.end();
});
