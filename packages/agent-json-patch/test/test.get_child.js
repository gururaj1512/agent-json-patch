'use strict';

// MODULES //

var tape = require( 'tape' );
var getChild = require( './../lib/get_child.js' );


// TESTS //

tape( 'getChild: the function returns the value of a property or position', function test( t ) {
	t.strictEqual( getChild( {
		'a': 1
	}, 'a' ), 1, 'property' );
	t.strictEqual( getChild( {
		'a': null
	}, 'a' ), null, 'null' );
	t.strictEqual( getChild( [ 'a', 'b' ], '1' ), 'b', 'position' );
	t.end();
});

tape( 'getChild: the function returns `undefined` if there is no such value', function test( t ) {
	var values;
	var i;

	values = [ {}, [], null, void 0, 'abc', 5, true ];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( getChild( values[ i ], '0' ), void 0, 'value ' + i );
	}
	t.strictEqual( getChild( [ 'a' ], 'length' ), void 0, 'length of an array' );
	t.strictEqual( getChild( {}, 'toString' ), void 0, 'inherited property' );
	t.strictEqual( getChild( {}, '__proto__' ), void 0, 'prototype' );
	t.end();
});
