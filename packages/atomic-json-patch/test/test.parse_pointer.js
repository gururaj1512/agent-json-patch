'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var parsePointer = require( './../lib/parse_pointer.js' );


// TESTS //

tape( 'parsePointer: main export is a function', function test( t ) {
	t.strictEqual( typeof parsePointer, 'function', 'main export is a function' );
	t.end();
});

tape( 'parsePointer: the function parses every example in RFC 6901, section 5', function test( t ) {
	var expected;
	var values;
	var i;

	values = [
		'',
		'/foo',
		'/foo/0',
		'/',
		'/a~1b',
		'/c%d',
		'/e^f',
		'/g|h',
		'/i\\j',
		'/k"l',
		'/ ',
		'/m~0n'
	];
	expected = [
		[],
		[ 'foo' ],
		[ 'foo', '0' ],
		[ '' ],
		[ 'a/b' ],
		[ 'c%d' ],
		[ 'e^f' ],
		[ 'g|h' ],
		[ 'i\\j' ],
		[ 'k"l' ],
		[ ' ' ],
		[ 'm~n' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		t.deepEqual( parsePointer( values[ i ] ), expected[ i ], 'returns expected value for ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'parsePointer: the function decodes `~1` before `~0` (RFC 6901, section 4)', function test( t ) {
	t.deepEqual( parsePointer( '/~01' ), [ '~1' ], 'returns expected value' );
	t.deepEqual( parsePointer( '/~10' ), [ '/0' ], 'returns expected value' );
	t.deepEqual( parsePointer( '/~0~1/~1~0' ), [ '~/', '/~' ], 'returns expected value' );
	t.deepEqual( parsePointer( '/~00~11' ), [ '~0/1' ], 'returns expected value' );
	t.deepEqual( parsePointer( '/~1~1/~0~0' ), [ '//', '~~' ], 'decodes every escape in a token' );
	t.end();
});

tape( 'parsePointer: the function keeps empty tokens', function test( t ) {
	t.deepEqual( parsePointer( '//' ), [ '', '' ], 'returns expected value' );
	t.deepEqual( parsePointer( '/a/' ), [ 'a', '' ], 'returns expected value' );
	t.deepEqual( parsePointer( '//a' ), [ '', 'a' ], 'returns expected value' );
	t.end();
});

tape( 'parsePointer: the function does not change characters which are not escaped', function test( t ) {
	t.deepEqual( parsePointer( '/\u0000/\n' ), [ '\u0000', '\n' ], 'keeps control characters' );
	t.deepEqual( parsePointer( '/%2F' ), [ '%2F' ], 'does not decode percent-encoding' );
	t.deepEqual( parsePointer( '/\u00e9' ), [ '\u00e9' ], 'does not normalize Unicode' );
	t.deepEqual( parsePointer( '/e\u0301' ), [ 'e\u0301' ], 'does not normalize Unicode' );
	t.deepEqual( parsePointer( '/items/-/01' ), [ 'items', '-', '01' ], 'does not interpret array positions' );
	t.end();
});

tape( 'parsePointer: the function throws an error if the pointer does not start with `/`', function test( t ) {
	var expected;
	var values;
	var i;

	values = [
		'foo',
		'foo/bar',
		' ',
		' /foo',
		'#/foo',
		'~0',
		'~'
	];

	for ( i = 0; i < values.length; i++ ) {
		expected = new PatchError( 'INVALID_POINTER', values[ i ], 'pointer must be empty or start with `/`' );
		t.throws( parsePointer.bind( null, values[ i ] ), expected, 'throws for ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'parsePointer: the function throws an error if a `~` is not followed by `0` or `1`', function test( t ) {
	var expected;
	var values;
	var i;

	values = [
		'/~',
		'/~2',
		'/~a',
		'/foo~',
		'/foo~/bar',
		'/~~0',
		'/ok/~1/~'
	];

	for ( i = 0; i < values.length; i++ ) {
		expected = new PatchError( 'INVALID_POINTER', values[ i ], 'each `~` in a pointer must be followed by `0` or `1`' );
		t.throws( parsePointer.bind( null, values[ i ] ), expected, 'throws for ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'parsePointer: the function throws an error if not provided a string', function test( t ) {
	var expected;
	var values;
	var i;

	expected = new PatchError( 'INVALID_POINTER', null, 'pointer must be a string' );
	values = [
		5,
		NaN,
		true,
		null,
		void 0,
		[],
		[ '/foo' ],
		{},
		new String( '/foo' ),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parsePointer.bind( null, values[ i ] ), expected, 'throws for value ' + i );
	}
	t.throws( parsePointer, expected, 'throws without an argument' );
	t.end();
});

tape( 'parsePointer: the function checks only the syntax, so it accepts tokens which are not safe as keys', function test( t ) {
	t.deepEqual( parsePointer( '/__proto__/x' ), [ '__proto__', 'x' ], 'returns expected value' );
	t.deepEqual( parsePointer( '/constructor/prototype' ), [ 'constructor', 'prototype' ], 'returns expected value' );
	t.end();
});

tape( 'parsePointer: the function returns a new array each time', function test( t ) {
	var tokens = parsePointer( '/a/b' );
	tokens.push( 'c' );
	t.deepEqual( parsePointer( '/a/b' ), [ 'a', 'b' ], 'is not affected by changes to an earlier result' );

	tokens = parsePointer( '' );
	tokens.push( 'c' );
	t.deepEqual( parsePointer( '' ), [], 'is not affected by changes to an earlier result' );
	t.end();
});
