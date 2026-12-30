'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var parsePointer = require( './../lib/parse_pointer.js' );
var formatPointer = require( './../lib/format_pointer.js' );


// TESTS //

tape( 'formatPointer: main export is a function', function test( t ) {
	t.strictEqual( typeof formatPointer, 'function', 'main export is a function' );
	t.end();
});

tape( 'formatPointer: the function joins tokens into a pointer', function test( t ) {
	t.strictEqual( formatPointer( [] ), '', 'returns expected value' );
	t.strictEqual( formatPointer( [ '' ] ), '/', 'returns expected value' );
	t.strictEqual( formatPointer( [ '', '' ] ), '//', 'returns expected value' );
	t.strictEqual( formatPointer( [ 'foo', '0', '-' ] ), '/foo/0/-', 'returns expected value' );
	t.end();
});

tape( 'formatPointer: the function encodes `~` before `/` (RFC 6901, section 3)', function test( t ) {
	t.strictEqual( formatPointer( [ 'a/b' ] ), '/a~1b', 'returns expected value' );
	t.strictEqual( formatPointer( [ 'm~n' ] ), '/m~0n', 'returns expected value' );
	t.strictEqual( formatPointer( [ '~1' ] ), '/~01', 'returns expected value' );
	t.strictEqual( formatPointer( [ '~/', '//~~' ] ), '/~0~1/~1~1~0~0', 'returns expected value' );
	t.end();
});

tape( 'formatPointer: `parsePointer` gives back the same tokens', function test( t ) {
	var values;
	var i;

	values = [
		[],
		[ '' ],
		[ '', '', '' ],
		[ '~', '/', '~0', '~1', '~01', '/~1' ],
		[ 'a b', '%2F', '#', '\\', '"', '\u0000', 'e\u0301', '\ud83d\ude00' ],
		[ '__proto__', 'constructor', 'prototype' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		t.deepEqual( parsePointer( formatPointer( values[ i ] ) ), values[ i ], 'returns expected value' );
	}
	t.end();
});

tape( 'formatPointer: the function throws an error if not provided an array of strings', function test( t ) {
	var expected;
	var values;
	var i;

	expected = new PatchError( 'INVALID_POINTER', null, 'tokens must be an array of strings' );
	values = [
		'/foo',
		5,
		true,
		null,
		void 0,
		{},
		{
			'length': 0
		},
		function noop() {},
		[ 0 ],
		[ 'items', 0 ],
		[ 'a', null ],
		[ void 0 ],
		[ [ 'a' ] ],
		new Array( 1 ),
		[ 'secret', 12345 ]
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( formatPointer.bind( null, values[ i ] ), expected, 'throws for value ' + i );
	}
	t.end();
});

tape( 'formatPointer: the function does not change its input', function test( t ) {
	var tokens = Object.freeze( [ 'a/b', 'm~n' ] );
	t.strictEqual( formatPointer( tokens ), '/a~1b/m~0n', 'accepts a frozen array' );
	t.deepEqual( tokens, [ 'a/b', 'm~n' ], 'tokens are the same' );
	t.end();
});
