'use strict';

// MODULES //

var tape = require( 'tape' );
var checkState = require( './../lib/check_state.js' );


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

tape( 'checkState: the function accepts every JSON value', function test( t ) {
	var values;
	var i;

	values = [
		'a',
		0,
		false,
		null,
		[],
		{},
		[ 1, [ null ], {} ],
		{
			'a': void 0
		},
		JSON.parse( '{"__proto__":1,"constructor":{"a":[]}}' )
	];

	for ( i = 0; i < values.length; i++ ) {
		t.doesNotThrow( checkState.bind( null, values[ i ], [] ), 'accepts value ' + i );
	}
	t.end();
});

tape( 'checkState: the function throws an error for values which are not JSON', function test( t ) {
	var values;
	var i;

	values = [
		NaN,
		Infinity,
		new Date(),
		new Map(),
		Symbol( 'a' ),
		BigInt( 1 ),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( checkState.bind( null, {
			'a/b': [ 1, values[ i ] ]
		}, [] ), {
			'name': 'AgentPatchError',
			'code': 'INVALID_STATE',
			'path': '/a~1b/1',
			'message': 'state contains a value which is not JSON'
		}, 'throws for value ' + i );
	}
	t.throws( checkState.bind( null, void 0, [] ), {
		'code': 'INVALID_STATE',
		'path': ''
	}, 'throws if there is no state' );
	t.end();
});

tape( 'checkState: the function throws an error for more than 1,000 levels', function test( t ) {
	var expected;
	var circular;

	expected = {
		'code': 'INVALID_STATE',
		'path': null,
		'message': 'state is more than 1,000 levels deep'
	};
	circular = {};
	circular.self = circular;

	t.doesNotThrow( checkState.bind( null, createNested( 1001 ), [] ), 'accepts the deepest state' );
	t.throws( checkState.bind( null, createNested( 1002 ), [] ), expected, 'throws for one more level' );
	t.throws( checkState.bind( null, circular, [] ), expected, 'throws for a state which contains itself' );
	t.end();
});
