'use strict';

// MODULES //

var tape = require( 'tape' );
var main = require( 'atomic-json-patch' );


// TESTS //

tape( 'require: the package exports only its public functions', function test( t ) {
	t.deepEqual( Object.keys( main ).sort(), [ 'apply', 'formatPointer', 'getValue', 'parsePointer' ], 'exports expected names' );
	t.end();
});

tape( 'require: the package applies a patch', function test( t ) {
	var patch = [
		{
			'op': 'remove',
			'path': '/0'
		}
	];
	t.deepEqual( main.apply( [ 'a', 'b' ], patch ).document, [ 'b' ], 'returns expected document' );
	t.end();
});

tape( 'require: the package reads a value', function test( t ) {
	t.strictEqual( main.getValue( [ 'a', 'b' ], '/1' ), 'b', 'returns expected value' );
	t.end();
});

tape( 'require: the pointer example in the README works', function test( t ) {
	t.deepEqual( main.parsePointer( '/a~1b/0' ), [ 'a/b', '0' ], 'returns expected value' );
	t.strictEqual( main.formatPointer( [ 'a/b', '0' ] ), '/a~1b/0', 'returns expected value' );
	t.end();
});
