'use strict';

// MODULES //

var tape = require( 'tape' );
var countValues = require( './../lib/count_values.js' );


// FUNCTIONS //

/**
* Creates an object which holds the same value twice at each level.
*
* @private
* @param {PositiveInteger} levels - number of levels
* @returns {Object} object
*/
function createDoubled( levels ) {
	var out;
	var i;

	out = {};

	for ( i = 0; i < levels; i++ ) {
		out = {
			'a': out,
			'b': out
		};
	}
	return out;
}


// TESTS //

tape( 'countValues: the function counts every value, including the value itself', function test( t ) {
	t.strictEqual( countValues( 'abc', 0, 10 ), 1, 'string' );
	t.strictEqual( countValues( null, 0, 10 ), 1, 'null' );
	t.strictEqual( countValues( {}, 0, 10 ), 1, 'empty object' );
	t.strictEqual( countValues( [ 1, 2 ], 0, 10 ), 3, 'array' );
	t.strictEqual( countValues( {
		'a': [ 1, {} ],
		'b': void 0
	}, 0, 10 ), 4, 'undefined counts as absent' );
	t.end();
});

tape( 'countValues: the count is above `max` if there are too many values', function test( t ) {
	t.strictEqual( countValues( [ 1, 2 ], 0, 3 ), 3, 'exactly `max`' );
	t.ok( countValues( [ 1, 2 ], 0, 2 ) > 2, 'one too many' );
	t.ok( countValues( [ [ 1 ], [ 1 ], [ 1 ] ], 0, 6 ) > 6, 'one too many inside' );
	t.ok( countValues( 'a', 0, 0 ) > 0, 'nothing is allowed' );
	t.end();
});

tape( 'countValues: the function stops early', function test( t ) {
	// This has more than 10^15 values, so counting all of them would never end:
	t.ok( countValues( createDoubled( 50 ), 0, 1000 ) > 1000, 'returns' );
	t.end();
});

tape( 'countValues: the function throws an error if the value is too deep for its new place', function test( t ) {
	t.strictEqual( countValues( [ 1 ], 999, 10 ), 2, 'accepts 1,000 levels' );
	t.throws( countValues.bind( null, [ 1 ], 1000, 10 ), {
		'name': 'AgentPatchError',
		'code': 'INVALID_PATCH',
		'path': null,
		'message': 'the state would be more than 1,000 levels deep'
	}, 'throws for one more level' );
	t.end();
});
