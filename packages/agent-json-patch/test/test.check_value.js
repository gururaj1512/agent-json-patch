'use strict';

// MODULES //

var tape = require( 'tape' );
var checkValue = require( './../lib/check_value.js' );


// FUNCTIONS //

/**
* Creates an array with other arrays inside it.
*
* @private
* @param {PositiveInteger} levels - number of arrays
* @returns {Array} array
*/
function createNested( levels ) {
	var out;
	var i;

	out = [];

	for ( i = 1; i < levels; i++ ) {
		out = [ out ];
	}
	return out;
}


// TESTS //

tape( 'checkValue: the function accepts every JSON value', function test( t ) {
	var values;
	var i;

	values = [
		'a',
		0,
		true,
		null,
		[],
		{},
		[ 'a', [ 1, null ], {} ],
		JSON.parse( '{"a":{"b":[1,{"c":null}]},"":"","toString":1,"proto":2}' ),
		Object.create( null )
	];

	for ( i = 0; i < values.length; i++ ) {
		t.doesNotThrow( checkValue.bind( null, values[ i ], 0 ), 'accepts value ' + i );
	}
	t.end();
});

tape( 'checkValue: an undefined property counts as absent', function test( t ) {
	t.doesNotThrow( checkValue.bind( null, {
		'a': void 0
	}, 0 ), 'accepts the object' );
	t.end();
});

tape( 'checkValue: the function throws an error for a forbidden key at any level', function test( t ) {
	var values;
	var i;

	values = [
		'{"__proto__":{"admin":true}}',
		'{"constructor":1}',
		'{"prototype":null}',
		'[0,{"a":{"__proto__":1}}]',
		'{"a":[[{"constructor":{}}]]}'
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( checkValue.bind( null, JSON.parse( values[ i ] ), 0 ), {
			'name': 'AgentPatchError',
			'code': 'INVALID_PATCH',
			'path': null,
			'message': '`value` must not contain the keys `__proto__`, `constructor` or `prototype`'
		}, 'throws for ' + values[ i ] );
	}
	t.end();
});

tape( 'checkValue: the function throws an error for values which are not JSON', function test( t ) {
	var values;
	var i;

	values = [
		void 0,
		NaN,
		Infinity,
		new Date(),
		new Map(),
		Symbol( 'a' ),
		BigInt( 1 ),
		new Array( 1 ),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( checkValue.bind( null, [ values[ i ] ], 0 ), {
			'name': 'AgentPatchError',
			'code': 'INVALID_PATCH',
			'path': null,
			'message': '`value` must only contain JSON values'
		}, 'throws for value ' + i );
	}
	t.end();
});

tape( 'checkValue: the function throws an error if the value is too deep for its place', function test( t ) {
	var expected;
	var circular;

	expected = {
		'name': 'AgentPatchError',
		'code': 'INVALID_PATCH',
		'path': null,
		'message': '`value` is more than 1,000 levels deep'
	};
	circular = {};
	circular.self = circular;

	t.doesNotThrow( checkValue.bind( null, createNested( 1001 ), 0 ), 'accepts the deepest value at the top' );
	t.throws( checkValue.bind( null, createNested( 1002 ), 0 ), expected, 'throws for one more level' );
	t.doesNotThrow( checkValue.bind( null, createNested( 1 ), 1000 ), 'accepts the deepest place' );
	t.throws( checkValue.bind( null, createNested( 2 ), 1000 ), expected, 'adds the level of the place' );
	t.throws( checkValue.bind( null, 'a', 1001 ), expected, 'throws for a place which is too deep' );
	t.throws( checkValue.bind( null, createNested( 50000 ), 0 ), expected, 'does not overflow the call stack' );
	t.throws( checkValue.bind( null, circular, 0 ), expected, 'throws for a value which contains itself' );
	t.end();
});
