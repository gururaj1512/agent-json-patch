'use strict';

// MODULES //

var tape = require( 'tape' );
var isId = require( './../lib/is_id.js' );


// TESTS //

tape( 'isId: the function returns `true` for strings and finite numbers', function test( t ) {
	var values;
	var i;

	values = [
		'eggs',
		'0',
		' ',
		'-',
		'*',
		'a/b',
		'toString',
		'Constructor',
		0,
		-1,
		1.5
	];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( isId( values[ i ] ), true, 'returns true for ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'isId: the function returns `false` for an empty string and forbidden keys', function test( t ) {
	t.strictEqual( isId( '' ), false, 'empty string' );
	t.strictEqual( isId( '__proto__' ), false, '__proto__' );
	t.strictEqual( isId( 'constructor' ), false, 'constructor' );
	t.strictEqual( isId( 'prototype' ), false, 'prototype' );
	t.end();
});

tape( 'isId: the function returns `false` for other values', function test( t ) {
	var values;
	var i;

	values = [
		NaN,
		Infinity,
		true,
		null,
		void 0,
		[],
		[ 'eggs' ],
		{},
		new String( 'eggs' ),
		Symbol( 'eggs' ),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( isId( values[ i ] ), false, 'returns false for value ' + i );
	}
	t.end();
});
