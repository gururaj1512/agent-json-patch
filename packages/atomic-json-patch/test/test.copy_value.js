'use strict';

// MODULES //

var tape = require( 'tape' );
var copyValue = require( './../lib/copy_value.js' );


// FUNCTIONS //

/**
* Returns nested arrays.
*
* @private
* @param {PositiveInteger} depth - number of arrays
* @returns {Array} nested arrays
*/
function nestArrays( depth ) {
	return JSON.parse( '['.repeat( depth ) + ']'.repeat( depth ) );
}

/**
* Returns nested objects.
*
* @private
* @param {PositiveInteger} depth - number of objects
* @returns {Object} nested objects
*/
function nestObjects( depth ) {
	return JSON.parse( '{"a":'.repeat( depth ) + '1' + '}'.repeat( depth ) );
}


// TESTS //

tape( 'copyValue: the function returns primitives', function test( t ) {
	var values;
	var i;

	values = [
		'',
		'a',
		0,
		-0,
		3.14,
		-1e308,
		true,
		false,
		null
	];

	for ( i = 0; i < values.length; i++ ) {
		t.ok( Object.is( copyValue( values[ i ] ), values[ i ] ), 'returns value ' + i );
	}
	t.end();
});

tape( 'copyValue: the function copies every array and object', function test( t ) {
	var value;
	var out;

	value = {
		'a': [
			1,
			{
				'b': null
			}
		],
		'c': {}
	};
	out = copyValue( value );

	t.deepEqual( out, value, 'returns an equal value' );
	t.notEqual( out, value, 'copies the root' );
	t.notEqual( out.a, value.a, 'copies an array' );
	t.notEqual( out.a[ 1 ], value.a[ 1 ], 'copies an object in an array' );
	t.notEqual( out.c, value.c, 'copies an empty object' );
	t.end();
});

tape( 'copyValue: the function accepts frozen values and returns a value which can be changed', function test( t ) {
	var out = copyValue( Object.freeze( [ 1 ] ) );
	out.push( 2 );
	t.deepEqual( out, [ 1, 2 ], 'returns expected value' );
	t.end();
});

tape( 'copyValue: the function keeps `__proto__`, `constructor` and `prototype` as ordinary data', function test( t ) {
	var text;
	var out;

	text = '{"__proto__":{"x":1},"constructor":{"prototype":{"x":1}}}';
	out = copyValue( JSON.parse( text ) );

	t.strictEqual( JSON.stringify( out ), text, 'keeps every key' );
	t.strictEqual( Object.getPrototypeOf( out ), Object.prototype, 'does not change the prototype of the copy' );
	t.strictEqual( out.x, void 0, 'does not add an inherited property' );
	t.strictEqual( Object.prototype.x, void 0, 'does not change `Object.prototype`' );
	t.end();
});

tape( 'copyValue: the function treats undefined properties as absent', function test( t ) {
	var value;
	var out;

	value = {
		'a': 1,
		'b': void 0
	};
	out = copyValue( value );

	t.deepEqual( Object.keys( out ), [ 'a' ], 'returns expected keys' );
	t.end();
});

tape( 'copyValue: the function ignores inherited, hidden and symbol properties, as `JSON.stringify` does', function test( t ) {
	var value = Object.create( null );
	value.a = 1;
	value[ Symbol( 'b' ) ] = 2;
	Object.defineProperty( value, 'c', {
		'value': 3,
		'enumerable': false
	});
	t.deepEqual( Reflect.ownKeys( copyValue( value ) ), [ 'a' ], 'returns expected keys' );
	t.end();
});

tape( 'copyValue: the function returns `undefined` if a value is not JSON', function test( t ) {
	var values;
	var i;

	values = [
		void 0,
		NaN,
		Infinity,
		-Infinity,
		BigInt( 1 ),
		Symbol( 'a' ),
		function noop() {},
		new Date(),
		new Map(),
		new String( 'a' ),
		/a/,
		new Array( 1 )
	];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( copyValue( values[ i ] ), void 0, 'returns undefined for value ' + i );
		t.strictEqual( copyValue( [ 1, [ values[ i ] ] ] ), void 0, 'returns undefined for value ' + i + ' in an array' );
	}


	// Start from 1, as an undefined property counts as absent:
	for ( i = 1; i < values.length; i++ ) {
		t.strictEqual( copyValue( Object.fromEntries( [ [ 'a', values[ i ] ] ] ) ), void 0, 'returns undefined for value ' + i + ' in an object' );
	}
	t.end();
});

tape( 'copyValue: the function rejects values which are more than 1,000 levels deep', function test( t ) {
	var value;

	value = nestArrays( 1000 );
	t.strictEqual( JSON.stringify( copyValue( value ) ), JSON.stringify( value ), 'copies 1,000 arrays' );

	value = nestObjects( 1000 );
	t.strictEqual( JSON.stringify( copyValue( value ) ), JSON.stringify( value ), 'copies 1,000 objects' );

	t.strictEqual( copyValue( nestArrays( 1001 ) ), void 0, 'rejects 1,001 arrays' );
	t.strictEqual( copyValue( nestObjects( 1001 ) ), void 0, 'rejects 1,001 objects' );
	t.strictEqual( copyValue( nestArrays( 100000 ) ), void 0, 'does not overflow the call stack' );
	t.end();
});

tape( 'copyValue: the function rejects values which contain themselves', function test( t ) {
	var value = {};
	value.a = [ value ];
	value.b = [ value ];
	t.strictEqual( copyValue( value ), void 0, 'returns undefined' );
	t.end();
});
