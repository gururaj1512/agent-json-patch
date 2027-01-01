'use strict';

// MODULES //

var tape = require( 'tape' );
var parsePointer = require( './../lib/engine.js' ).parsePointer;
var parseArrayKeys = require( './../lib/parse_array_keys.js' );
var findKeyField = require( './../lib/find_key_field.js' );


// VARIABLES //

var LISTS = parseArrayKeys({
	'/orders': 'id',
	'/orders/*/items': 'sku'
});


// TESTS //

tape( 'findKeyField: the function returns the ID field of a list', function test( t ) {
	t.strictEqual( findKeyField( parsePointer( '/orders' ), LISTS ), 'id', 'finds a list by its path' );
	t.strictEqual( findKeyField( parsePointer( '/orders/o1/items' ), LISTS ), 'sku', 'finds a list inside an item' );
	t.strictEqual( findKeyField( parsePointer( '/orders/o2/items' ), LISTS ), 'sku', 'finds the same list of another item' );
	t.end();
});

tape( 'findKeyField: the function returns `null` for every other path', function test( t ) {
	var paths;
	var i;

	paths = [
		'',
		'/tags',
		'/orders/o1',
		'/orders/o1/notes',
		'/orders/items',
		'/orders/o1/items/milk',
		'/orders/o1/items/milk/items'
	];

	for ( i = 0; i < paths.length; i++ ) {
		t.strictEqual( findKeyField( parsePointer( paths[ i ] ), LISTS ), null, 'returns null for ' + JSON.stringify( paths[ i ] ) );
	}
	t.end();
});

tape( 'findKeyField: the function supports a document which is a list itself', function test( t ) {
	var lists = parseArrayKeys({
		'': 'id'
	});
	t.strictEqual( findKeyField( [], lists ), 'id', 'finds the document' );
	t.strictEqual( findKeyField( [ 'o1' ], lists ), null, 'does not match an item' );
	t.end();
});

tape( 'findKeyField: the function returns `null` without lists', function test( t ) {
	t.strictEqual( findKeyField( [ 'orders' ], [] ), null, 'returns null' );
	t.end();
});
