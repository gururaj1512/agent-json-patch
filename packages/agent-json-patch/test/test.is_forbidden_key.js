'use strict';

// MODULES //

var tape = require( 'tape' );
var isForbiddenKey = require( './../lib/is_forbidden_key.js' );


// TESTS //

tape( 'isForbiddenKey: the function returns `true` for a key which could reach a prototype', function test( t ) {
	t.strictEqual( isForbiddenKey( '__proto__' ), true, '__proto__' );
	t.strictEqual( isForbiddenKey( 'constructor' ), true, 'constructor' );
	t.strictEqual( isForbiddenKey( 'prototype' ), true, 'prototype' );
	t.end();
});

tape( 'isForbiddenKey: the function returns `false` for other keys', function test( t ) {
	var keys;
	var i;

	keys = [
		'',
		'id',
		'0',
		'proto',
		'__proto',
		'__proto__ ',
		'Constructor',
		'toString'
	];

	for ( i = 0; i < keys.length; i++ ) {
		t.strictEqual( isForbiddenKey( keys[ i ] ), false, 'returns false for ' + JSON.stringify( keys[ i ] ) );
	}
	t.end();
});
