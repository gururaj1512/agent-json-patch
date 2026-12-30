'use strict';

// MODULES //

var tape = require( 'tape' );
var isIndex = require( './../lib/is_index.js' );


// TESTS //

tape( 'isIndex: the function returns `true` for whole numbers without leading zeros', function test( t ) {
	t.strictEqual( isIndex( '0' ), true, 'accepts 0' );
	t.strictEqual( isIndex( '9' ), true, 'accepts 9' );
	t.strictEqual( isIndex( '10' ), true, 'accepts 10' );
	t.strictEqual( isIndex( '1234567890' ), true, 'accepts a large number' );
	t.end();
});

tape( 'isIndex: the function returns `false` for all other tokens', function test( t ) {
	var tokens;
	var i;

	tokens = [
		'',
		'-',
		'-1',
		'01',
		'00',
		'1.0',
		'1e0',
		'+1',
		' 1',
		'1 ',
		'1\n',
		'0x1',
		'a',
		'length'
	];

	for ( i = 0; i < tokens.length; i++ ) {
		t.strictEqual( isIndex( tokens[ i ] ), false, 'returns false for ' + JSON.stringify( tokens[ i ] ) );
	}
	t.end();
});
