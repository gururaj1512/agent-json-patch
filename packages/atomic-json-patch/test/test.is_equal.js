'use strict';

// MODULES //

var tape = require( 'tape' );
var isEqual = require( './../lib/is_equal.js' );


// FUNCTIONS //

/**
* Tests if two JSON texts have equal values, and checks that the order of the arguments does not matter.
*
* @private
* @param {Object} t - test object
* @param {string} a - first JSON text
* @param {string} b - second JSON text
* @param {boolean} expected - expected result
*/
function compare( t, a, b, expected ) {
	t.strictEqual( isEqual( JSON.parse( a ), JSON.parse( b ) ), expected, a + ' and ' + b );
	t.strictEqual( isEqual( JSON.parse( b ), JSON.parse( a ) ), expected, b + ' and ' + a );
}


// TESTS //

tape( 'isEqual: the function returns `true` if two values are equal', function test( t ) {
	compare( t, '"a"', '"a"', true );
	compare( t, 'null', 'null', true );
	compare( t, 'false', 'false', true );
	compare( t, '[]', '[]', true );
	compare( t, '{}', '{}', true );
	compare( t, '[1,[2,{"a":null}]]', '[1,[2,{"a":null}]]', true );
	t.end();
});

tape( 'isEqual: the function compares numbers by value (RFC 6902, section 4.6)', function test( t ) {
	compare( t, '1', '1.0', true );
	compare( t, '100', '1e2', true );
	compare( t, '0', '-0', true );
	compare( t, '1', '1.5', false );
	t.end();
});

tape( 'isEqual: the function ignores the order of keys, but not the order of items (RFC 6902, section 4.6)', function test( t ) {
	compare( t, '{"a":1,"b":{"c":2,"d":3}}', '{"b":{"d":3,"c":2},"a":1}', true );
	compare( t, '[1,2]', '[2,1]', false );
	t.end();
});

tape( 'isEqual: the function returns `false` if two values have different types', function test( t ) {
	compare( t, '10', '"10"', false );
	compare( t, '0', 'false', false );
	compare( t, '0', 'null', false );
	compare( t, '""', 'null', false );
	compare( t, '[]', '{}', false );
	compare( t, '[]', 'null', false );
	compare( t, '{}', 'null', false );
	compare( t, '["a"]', '{"0":"a"}', false );
	compare( t, '"a"', '["a"]', false );
	t.end();
});

tape( 'isEqual: the function returns `false` if a part is missing or different', function test( t ) {
	compare( t, '[1]', '[1,2]', false );
	compare( t, '[1]', '[1,null]', false );
	compare( t, '{"a":1}', '{"a":1,"b":2}', false );
	compare( t, '{"a":1}', '{"b":1}', false );
	compare( t, '{"a":null}', '{"b":null}', false );
	compare( t, '{"a":[{"b":1}]}', '{"a":[{"b":2}]}', false );
	compare( t, '"\\u00e9"', '"e\\u0301"', false );
	t.end();
});

tape( 'isEqual: the function does not compare inherited properties', function test( t ) {
	compare( t, '{"__proto__":{}}', '{"a":1}', false );
	compare( t, '{"__proto__":{"a":1}}', '{"__proto__":{"a":1}}', true );
	compare( t, '{"toString":1}', '{"valueOf":1}', false );
	t.end();
});

tape( 'isEqual: the function treats undefined properties as absent', function test( t ) {
	var a;
	var b;

	a = {
		'x': 1,
		'y': void 0
	};
	b = {
		'x': 1
	};
	t.strictEqual( isEqual( a, b ), true, 'returns expected value' );
	t.strictEqual( isEqual( b, a ), true, 'returns expected value' );

	b.z = 2;
	t.strictEqual( isEqual( a, b ), false, 'returns expected value' );
	t.strictEqual( isEqual( b, a ), false, 'returns expected value' );
	t.end();
});

tape( 'isEqual: the function returns `false` if a value is not JSON', function test( t ) {
	t.strictEqual( isEqual( new Date( 0 ), {} ), false, 'returns expected value' );
	t.strictEqual( isEqual( new Date( 0 ), new Date( 0 ) ), false, 'returns expected value' );
	t.strictEqual( isEqual( [ void 0 ], [ null ] ), false, 'returns expected value' );
	t.strictEqual( isEqual( [ void 0 ], [] ), false, 'returns expected value' );
	t.end();
});

tape( 'isEqual: the function does not go deeper than the less nested value', function test( t ) {
	var deep = JSON.parse( '['.repeat( 100000 ) + ']'.repeat( 100000 ) );
	t.strictEqual( isEqual( deep, [ [ [] ] ] ), false, 'returns expected value' );
	t.strictEqual( isEqual( [ [ [] ] ], deep ), false, 'returns expected value' );
	t.end();
});
