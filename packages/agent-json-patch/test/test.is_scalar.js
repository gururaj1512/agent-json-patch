'use strict';

// MODULES //

var tape = require( 'tape' );
var isScalar = require( './../lib/is_scalar.js' );


// TESTS //

tape( 'isScalar: the function returns `true` for JSON values which have nothing inside', function test( t ) {
	var values;
	var i;

	values = [ 'a', '', 0, -1.5, true, false, null ];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( isScalar( values[ i ] ), true, 'returns true for ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'isScalar: the function returns `false` for other values', function test( t ) {
	var values;
	var i;

	values = [
		[],
		{},
		void 0,
		NaN,
		Infinity,
		new Date(),
		new String( 'a' ),
		Symbol( 'a' ),
		BigInt( 1 ),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( isScalar( values[ i ] ), false, 'returns false for value ' + i );
	}
	t.end();
});
