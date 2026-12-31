'use strict';

// MODULES //

var tape = require( 'tape' );
var isDocument = require( './../lib/is_document.js' );


// TESTS //

tape( 'isDocument: the function returns `true` for a JSON value', function test( t ) {
	var values;
	var i;

	values = [ null, '', 'a', 0, -1.5, true, false, [], {}, Object.create( null ) ];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( isDocument( values[ i ] ), true, 'returns true for value ' + i );
	}
	t.end();
});

tape( 'isDocument: the function returns `false` for a value which is not JSON', function test( t ) {
	var values;
	var i;

	values = [ void 0, NaN, Infinity, -Infinity, BigInt( 1 ), Symbol( 'a' ), new Date(), new Map(), /a/, isDocument ];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( isDocument( values[ i ] ), false, 'returns false for value ' + i );
	}
	t.end();
});

tape( 'isDocument: the function does not search inside arrays and objects', function test( t ) {
	t.strictEqual( isDocument( [ void 0 ] ), true, 'returns true' );
	t.end();
});
