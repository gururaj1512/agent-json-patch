'use strict';

// MODULES //

var tape = require( 'tape' );
var hasToken = require( './../lib/has_token.js' );


// TESTS //

tape( 'hasToken: the function returns `true` for an existing array position', function test( t ) {
	var arr = new Array( 11 ).fill( 'a' );
	t.strictEqual( hasToken( arr, '0' ), true, 'finds the first item' );
	t.strictEqual( hasToken( arr, '9' ), true, 'finds an item' );
	t.strictEqual( hasToken( arr, '10' ), true, 'finds the last item' );
	t.end();
});

tape( 'hasToken: the function returns `false` for all other array tokens', function test( t ) {
	var tokens;
	var i;

	tokens = [
		'2',
		'-',
		'-1',
		'01',
		'00',
		'1.0',
		'1e0',
		'+1',
		' 1',
		'1\n',
		'0x1',
		'',
		'length',
		'map',
		'99999999999999999999'
	];

	for ( i = 0; i < tokens.length; i++ ) {
		t.strictEqual( hasToken( [ 'a', 'b' ], tokens[ i ] ), false, 'returns false for ' + JSON.stringify( tokens[ i ] ) );
	}
	t.strictEqual( hasToken( [], '0' ), false, 'returns false for an empty array' );
	t.end();
});

tape( 'hasToken: the function returns `true` for an existing property', function test( t ) {
	var keys;
	var obj;
	var i;

	obj = {
		'a': 1,
		'': 2,
		'01': 3,
		'-': 4,
		'null': null,
		'false': false,
		'toString': 'own'
	};
	keys = Object.keys( obj );

	for ( i = 0; i < keys.length; i++ ) {
		t.strictEqual( hasToken( obj, keys[ i ] ), true, 'finds ' + JSON.stringify( keys[ i ] ) );
	}
	t.end();
});

tape( 'hasToken: the function returns `false` for a missing, inherited or undefined property', function test( t ) {
	var obj = {
		'a': void 0
	};
	t.strictEqual( hasToken( obj, 'a' ), false, 'undefined property' );
	t.strictEqual( hasToken( obj, 'b' ), false, 'missing property' );
	t.strictEqual( hasToken( obj, 'toString' ), false, 'inherited method' );
	t.strictEqual( hasToken( obj, 'constructor' ), false, 'inherited constructor' );
	t.strictEqual( hasToken( obj, '__proto__' ), false, 'inherited prototype' );
	t.end();
});

tape( 'hasToken: the function returns `false` if the container is not an array or object', function test( t ) {
	var instance;
	var values;
	var i;

	instance = new Date();
	instance[ '0' ] = 'a';
	values = [
		'abc',
		5,
		true,
		null,
		void 0,
		function noop() {},
		instance
	];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( hasToken( values[ i ], '0' ), false, 'returns false for value ' + i );
	}
	t.end();
});
