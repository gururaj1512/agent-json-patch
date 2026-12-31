'use strict';

// MODULES //

var tape = require( 'tape' );
var specCases = require( 'json-patch-test-suite/spec_tests.json' );
var otherCases = require( 'json-patch-test-suite/tests.json' );
var apply = require( './../lib/apply.js' );


// FUNCTIONS //

/**
* Tests if a case of the community suite can be used.
*
* @private
* @param {Object} item - case
* @returns {boolean} boolean indicating if a case can be used
*/
function isActive( item ) {
	return Array.isArray( item.patch ) && !item.disabled;
}


// TESTS //

tape( 'suite: the community test suite for RFC 6902 passes', function test( t ) {
	var result;
	var cases;
	var item;
	var name;
	var i;

	cases = specCases.concat( otherCases ).filter( isActive );
	t.strictEqual( cases.length, 91, 'finds every case' );

	for ( i = 0; i < cases.length; i++ ) {
		item = cases[ i ];
		name = 'case ' + i + ': ' + ( item.comment || item.error || JSON.stringify( item.patch ) );
		result = apply( item.doc, item.patch );

		if ( item.error ) {
			t.strictEqual( result.ok, false, name );
			continue;
		}
		t.strictEqual( result.ok, true, name );

		// Some cases only say that the patch must work:
		if ( Object.hasOwn( item, 'expected' ) ) {
			t.deepEqual( result.document, item.expected, name + ': returns expected document' );
		}
		t.deepEqual( apply( result.document, result.undo ).document, item.doc, name + ': undo restores the document' );
	}
	t.end();
});
