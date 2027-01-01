'use strict';

// MODULES //

var tape = require( 'tape' );
var parsePointer = require( './../lib/engine.js' ).parsePointer;
var matchesPattern = require( './../lib/matches_pattern.js' );
var parsePattern = require( './../lib/parse_pattern.js' );


// FUNCTIONS //

/**
* Checks the result for several paths.
*
* @private
* @param {Object} t - test object
* @param {string} pattern - path pattern
* @param {Array<string>} paths - JSON Pointers
* @param {boolean} expected - expected result for each path
*/
function checkPaths( t, pattern, paths, expected ) {
	var actual;
	var i;

	for ( i = 0; i < paths.length; i++ ) {
		actual = matchesPattern( parsePointer( paths[ i ] ), parsePattern( pattern ) );
		t.strictEqual( actual, expected, JSON.stringify( pattern ) + ' and ' + JSON.stringify( paths[ i ] ) );
	}
}


// TESTS //

tape( 'matchesPattern: a pattern without wildcards matches its path and everything below', function test( t ) {
	checkPaths( t, '/cart/total', [ '/cart/total', '/cart/total/net', '/cart/total/net/0' ], true );
	checkPaths( t, '/cart/total', [ '', '/cart', '/cart/items', '/total', '/user/total' ], false );
	t.end();
});

tape( 'matchesPattern: `*` matches exactly one segment', function test( t ) {
	checkPaths( t, '/cart/items/*/qty', [ '/cart/items/eggs/qty', '/cart/items/0/qty', '/cart/items//qty' ], true );
	checkPaths( t, '/cart/items/*/qty', [ '/cart/items/qty', '/cart/items/eggs', '/cart/items/eggs/price', '/cart/items/eggs/size/qty' ], false );
	t.end();
});

tape( 'matchesPattern: `**` matches everything below, but not the path itself', function test( t ) {
	checkPaths( t, '/cart/**', [ '/cart/items', '/cart/items/eggs/qty', '/cart/' ], true );
	checkPaths( t, '/cart/**', [ '/cart', '', '/user/role' ], false );
	t.end();
});

tape( 'matchesPattern: patterns for the whole document', function test( t ) {
	checkPaths( t, '', [ '', '/', '/cart', '/cart/items/0' ], true );
	checkPaths( t, '/**', [ '/', '/cart', '/cart/items/0' ], true );
	checkPaths( t, '/**', [ '' ], false );
	t.end();
});

tape( 'matchesPattern: `*` and `**` at the end match the same paths, as a path includes everything below it', function test( t ) {
	checkPaths( t, '/cart/*', [ '/cart/items', '/cart/items/eggs/qty' ], true );
	checkPaths( t, '/cart/*', [ '/cart', '', '/user/role' ], false );
	t.end();
});

tape( 'matchesPattern: a segment must match completely', function test( t ) {
	checkPaths( t, '/cart', [ '/cart2', '/car', '/Cart', '/cart ', '/ cart', '/cart~0' ], false );
	checkPaths( t, '/items/1', [ '/items/01', '/items/10', '/items/1.0', '/items/-' ], false );
	t.end();
});

tape( 'matchesPattern: an escaped `/` does not separate segments', function test( t ) {
	checkPaths( t, '/cart/total', [ '/cart~1total' ], false );
	checkPaths( t, '/cart~1total', [ '/cart/total' ], false );
	checkPaths( t, '/cart~1total', [ '/cart~1total', '/cart~1total/net' ], true );
	checkPaths( t, '/*', [ '/cart~1total' ], true );
	t.end();
});

tape( 'matchesPattern: wildcards in a path are ordinary keys', function test( t ) {
	checkPaths( t, '/cart/total', [ '/*/total', '/cart/*', '/cart/**', '/**' ], false );
	checkPaths( t, '/cart/*/qty', [ '/cart/**', '/**' ], false );
	checkPaths( t, '/cart/*', [ '/cart/*' ], true );
	t.end();
});

tape( 'matchesPattern: a `*` which is only part of a segment is not a wildcard', function test( t ) {
	checkPaths( t, '/item*', [ '/items', '/item' ], false );
	checkPaths( t, '/***', [ '/items' ], false );
	checkPaths( t, '/item*', [ '/item*' ], true );
	t.end();
});

tape( 'matchesPattern: the function does not change its arguments', function test( t ) {
	var pattern = Object.freeze( [ 'cart', '**' ] );
	var tokens = Object.freeze( [ 'cart', 'total' ] );
	t.strictEqual( matchesPattern( tokens, pattern ), true, 'accepts frozen arrays' );
	t.end();
});
