'use strict';

// MODULES //

var tape = require( 'tape' );
var parsePointer = require( './../lib/engine.js' ).parsePointer;
var parsePattern = require( './../lib/parse_pattern.js' );
var isAllowed = require( './../lib/is_allowed.js' );


// VARIABLES //

var PATTERNS = [
	parsePattern( '/title' ),
	parsePattern( '/cart/items/*/qty' ),
	parsePattern( '/notes/**' )
];


// TESTS //

tape( 'isAllowed: the function returns `true` if any pattern matches', function test( t ) {
	t.strictEqual( isAllowed( parsePointer( '/title' ), PATTERNS ), true, 'matches the first pattern' );
	t.strictEqual( isAllowed( parsePointer( '/cart/items/eggs/qty' ), PATTERNS ), true, 'matches the second pattern' );
	t.strictEqual( isAllowed( parsePointer( '/notes/0/text' ), PATTERNS ), true, 'matches the last pattern' );
	t.end();
});

tape( 'isAllowed: the function returns `false` if no pattern matches', function test( t ) {
	var paths;
	var i;

	paths = [
		'',
		'/user/role',
		'/notes',
		'/cart',
		'/cart/items',
		'/cart/items/eggs',
		'/cart/items/eggs/price'
	];

	for ( i = 0; i < paths.length; i++ ) {
		t.strictEqual( isAllowed( parsePointer( paths[ i ] ), PATTERNS ), false, 'denies ' + JSON.stringify( paths[ i ] ) );
	}
	t.end();
});

tape( 'isAllowed: the function denies everything without patterns', function test( t ) {
	t.strictEqual( isAllowed( [], [] ), false, 'denies the whole document' );
	t.strictEqual( isAllowed( [ 'title' ], [] ), false, 'denies a path' );
	t.end();
});

tape( 'isAllowed: patterns are not combined to allow a path above them', function test( t ) {
	var patterns = [
		parsePattern( '/user/name' ),
		parsePattern( '/user/role' )
	];
	t.strictEqual( isAllowed( [ 'user' ], patterns ), false, 'denies the object which holds both fields' );
	t.end();
});
