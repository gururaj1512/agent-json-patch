'use strict';

// MODULES //

var path = require( 'path' );
var tape = require( 'tape' );
var fs = require( 'fs' );
var engine = require( './../lib/engine.js' );


// TESTS //

tape( 'engine: the file provides the functions which this package needs', function test( t ) {
	t.strictEqual( engine.formatPointer( [ 'a/b', '0' ] ), '/a~1b/0', 'provides `formatPointer`' );
	t.deepEqual( engine.parsePointer( '/a~1b/0' ), [ 'a/b', '0' ], 'provides `parsePointer`' );
	t.end();
});

tape( 'engine: no other file loads the patch engine', function test( t ) {
	var files;
	var code;
	var lib;
	var i;

	lib = path.dirname( require.resolve( './../lib/engine.js' ) );
	files = fs.readdirSync( lib );

	for ( i = 0; i < files.length; i++ ) {
		if ( files[ i ] !== 'engine.js' ) {
			code = fs.readFileSync( path.join( lib, files[ i ] ), 'utf8' );
			t.strictEqual( code.includes( 'require( \'atomic-json-patch' ), false, files[ i ] );
		}
	}
	t.end();
});
