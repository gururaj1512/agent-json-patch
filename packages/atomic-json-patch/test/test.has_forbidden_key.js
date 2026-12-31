'use strict';

// MODULES //

var tape = require( 'tape' );
var hasForbiddenKey = require( './../lib/has_forbidden_key.js' );


// TESTS //

tape( 'hasForbiddenKey: the function returns `true` if any key is forbidden', function test( t ) {
	t.strictEqual( hasForbiddenKey( [ '__proto__' ] ), true, '__proto__' );
	t.strictEqual( hasForbiddenKey( [ 'constructor', 'a' ] ), true, 'constructor' );
	t.strictEqual( hasForbiddenKey( [ 'a', '0', 'prototype' ] ), true, 'prototype' );
	t.end();
});

tape( 'hasForbiddenKey: the function returns `false` for other keys', function test( t ) {
	t.strictEqual( hasForbiddenKey( [] ), false, 'no keys' );
	t.strictEqual( hasForbiddenKey( [ 'a', '0' ] ), false, 'ordinary keys' );
	t.strictEqual( hasForbiddenKey( [ 'proto', 'Constructor', '__proto__ ', 'toString' ] ), false, 'similar keys' );
	t.end();
});
