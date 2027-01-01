'use strict';

// MODULES //

var tape = require( 'tape' );
var parsePattern = require( './../lib/parse_pattern.js' );


// TESTS //

tape( 'parsePattern: main export is a function', function test( t ) {
	t.strictEqual( typeof parsePattern, 'function', 'main export is a function' );
	t.end();
});

tape( 'parsePattern: the function splits a pattern into tokens', function test( t ) {
	var expected;
	var values;
	var i;

	values = [
		'',
		'/',
		'/cart/total',
		'/cart/items/*/qty',
		'/cart/**',
		'/**',
		'/*',
		'/*/*/**'
	];
	expected = [
		[],
		[ '' ],
		[ 'cart', 'total' ],
		[ 'cart', 'items', '*', 'qty' ],
		[ 'cart', '**' ],
		[ '**' ],
		[ '*' ],
		[ '*', '*', '**' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		t.deepEqual( parsePattern( values[ i ] ), expected[ i ], 'returns expected value for ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'parsePattern: the function decodes `~1` and `~0` (RFC 6901, section 4)', function test( t ) {
	t.deepEqual( parsePattern( '/a~1b/c~0d' ), [ 'a/b', 'c~d' ], 'returns expected value' );
	t.deepEqual( parsePattern( '/~01' ), [ '~1' ], 'decodes `~1` first' );
	t.end();
});

tape( 'parsePattern: the function keeps a `*` which is only part of a segment', function test( t ) {
	t.deepEqual( parsePattern( '/item*/***' ), [ 'item*', '***' ], 'returns expected value' );
	t.deepEqual( parsePattern( '/a**/b' ), [ 'a**', 'b' ], 'returns expected value' );
	t.end();
});

tape( 'parsePattern: the function throws an error if not provided a string', function test( t ) {
	var values;
	var i;

	values = [
		5,
		NaN,
		true,
		null,
		void 0,
		[],
		[ '/cart' ],
		{},
		Symbol( 'a' ),
		new String( '/cart' ),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parsePattern.bind( null, values[ i ] ), {
			'name': 'TypeError',
			'message': 'invalid option. Each path must be a string.'
		}, 'throws for value ' + i );
	}
	t.end();
});

tape( 'parsePattern: the function throws its own error if the pattern is not a JSON Pointer', function test( t ) {
	var values;
	var i;

	values = [
		'cart',
		'cart/**',
		'**',
		'*',
		' /cart',
		'#/cart',
		'/~',
		'/a~2b',
		'/cart/~'
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parsePattern.bind( null, values[ i ] ), {
			'name': 'Error',
			'message': 'invalid option. Path must be empty or start with `/`, and each `~` must be followed by `0` or `1`. Path: `' + values[ i ] + '`.'
		}, 'throws for ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'parsePattern: the function throws an error if the pattern has a forbidden key', function test( t ) {
	var values;
	var i;

	values = [
		'/__proto__',
		'/a/constructor/b',
		'/a/*/prototype',
		'/__proto__/**'
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parsePattern.bind( null, values[ i ] ), {
			'name': 'Error',
			'message': 'invalid option. Path must not contain `__proto__`, `constructor` or `prototype`. Path: `' + values[ i ] + '`.'
		}, 'throws for ' + values[ i ] );
	}
	t.end();
});

tape( 'parsePattern: the function throws an error if `**` is not at the end', function test( t ) {
	var values;
	var i;

	values = [
		'/**/qty',
		'/cart/**/qty',
		'/cart/**/',
		'/**/**'
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parsePattern.bind( null, values[ i ] ), {
			'name': 'Error',
			'message': 'invalid option. Path can only contain `**` at the end. Path: `' + values[ i ] + '`.'
		}, 'throws for ' + values[ i ] );
	}
	t.end();
});
