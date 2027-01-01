'use strict';

// MODULES //

var tape = require( 'tape' );
var vm = require( 'vm' );
var isObject = require( './../lib/is_object.js' );


// FUNCTIONS //

/**
* Class used to create an instance.
*
* @private
* @constructor
*/
function Foo() {
	this.a = 1;
}


// TESTS //

tape( 'isObject: the function returns `true` for JSON objects', function test( t ) {
	var values;
	var i;

	values = [
		{},
		{
			'a': 1
		},
		{
			'constructor': 'Ferrari'
		},
		JSON.parse( '{"__proto__":{"a":1}}' ),
		Object.create( null ),
		Object.freeze( {} ),
		vm.runInNewContext( '( { "a": 1 } )' )
	];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( isObject( values[ i ] ), true, 'returns true for value ' + i );
	}
	t.end();
});

tape( 'isObject: the function returns `false` for all other values', function test( t ) {
	var values;
	var i;

	values = [
		'a',
		5,
		true,
		null,
		void 0,
		[],
		vm.runInNewContext( '[]' ),
		function noop() {},
		new Date(),
		new Map(),
		new Foo(),
		new String( 'a' ),
		/a/,
		Object.create( {} )
	];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( isObject( values[ i ] ), false, 'returns false for value ' + i );
	}
	t.end();
});
