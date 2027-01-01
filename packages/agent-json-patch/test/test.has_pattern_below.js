'use strict';

// MODULES //

var tape = require( 'tape' );
var parsePointer = require( './../lib/engine.js' ).parsePointer;
var hasPatternBelow = require( './../lib/has_pattern_below.js' );
var parsePattern = require( './../lib/parse_pattern.js' );


// VARIABLES //

var PATTERNS = [
	parsePattern( '/title' ),
	parsePattern( '/cart/items/*/qty' ),
	parsePattern( '/notes/**' )
];


// FUNCTIONS //

/**
* Checks the result for several paths.
*
* @private
* @param {Object} t - test object
* @param {Array<string>} paths - JSON Pointers
* @param {boolean} expected - expected result for each path
*/
function checkPaths( t, paths, expected ) {
	var i;

	for ( i = 0; i < paths.length; i++ ) {
		t.strictEqual( hasPatternBelow( parsePointer( paths[ i ] ), PATTERNS ), expected, JSON.stringify( paths[ i ] ) );
	}
}


// TESTS //

tape( 'hasPatternBelow: the function returns `true` for every path above a pattern', function test( t ) {
	checkPaths( t, [ '', '/cart', '/cart/items', '/cart/items/eggs', '/notes' ], true );
	t.end();
});

tape( 'hasPatternBelow: the function returns `false` for other paths', function test( t ) {
	checkPaths( t, [ '/title', '/title/a', '/user', '/cart/total', '/cart2', '/cart/items/eggs/qty', '/cart/items/eggs/price', '/notes/a', '/items' ], false );
	t.end();
});

tape( 'hasPatternBelow: the function returns `false` without patterns', function test( t ) {
	t.strictEqual( hasPatternBelow( [], [] ), false, 'returns false' );
	t.end();
});

tape( 'hasPatternBelow: a pattern for the whole document has nothing above it', function test( t ) {
	t.strictEqual( hasPatternBelow( [], [ parsePattern( '' ) ] ), false, 'whole document' );
	t.strictEqual( hasPatternBelow( [], [ parsePattern( '/**' ) ] ), true, 'everything below the document' );
	t.end();
});
